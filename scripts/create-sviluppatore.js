// Crea o aggiorna l'account "sviluppatore" (ruolo sopra superadmin, solo Nicolò).
//
// Uso:
//   SVILUPPATORE_PASSWORD='...' MONGODB_URI='...' node scripts/create-sviluppatore.js
// Oppure senza SVILUPPATORE_PASSWORD: la password viene chiesta in modo
// interattivo e nascosta mentre si digita.
//
// La password NON va mai scritta in chiaro nel codice, nei log o negli
// argomenti del comando (sarebbe visibile con `ps`). Non viene mai loggata
// né stampata: a video escono solo username e ruolo.
//
// Eseguire dalla cartella backend, con le variabili d'ambiente del database
// (MONGODB_URI) già impostate, ad esempio dal file .env locale.
import 'dotenv/config';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import readline from 'node:readline';
import User from '../src/models/User.js';

// Chiede la password in modo interattivo senza mostrarla a video.
function promptPassword(question) {
  return new Promise((resolve) => {
    const rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout,
      terminal: true,
    });
    // Nasconde i caratteri digitati
    rl.stdoutMuted = true;
    const originalWrite = rl.output.write.bind(rl.output);
    rl.output.write = (chunk, ...args) => {
      if (rl.stdoutMuted && chunk !== '\n' && chunk !== '\r\n') return true;
      return originalWrite(chunk, ...args);
    };
    rl.question(question, (answer) => {
      rl.close();
      process.stdout.write('\n');
      resolve(answer);
    });
  });
}

async function main() {
  const mongoUri = process.env.MONGODB_URI;
  if (!mongoUri) {
    console.error('Errore: manca MONGODB_URI. Impostala da variabile d\'ambiente o file .env.');
    process.exit(1);
  }

  let password = process.env.SVILUPPATORE_PASSWORD;
  if (!password) {
    if (!process.stdin.isTTY) {
      console.error('Errore: SVILUPPATORE_PASSWORD non impostata e terminale non interattivo.');
      console.error('Esegui con: SVILUPPATORE_PASSWORD=\'...\' node scripts/create-sviluppatore.js');
      process.exit(1);
    }
    password = await promptPassword('Password per l\'utente sviluppatore: ');
    const confirm = await promptPassword('Ripeti la password: ');
    if (password !== confirm) {
      console.error('Errore: le due password non coincidono.');
      process.exit(1);
    }
  }
  if (password.length < 8) {
    console.error('Errore: la password deve essere di almeno 8 caratteri.');
    process.exit(1);
  }

  await mongoose.connect(mongoUri, { serverSelectionTimeoutMS: 10000 });
  const passwordHash = await bcrypt.hash(password, 10);

  const user = await User.findOneAndUpdate(
    { username: 'sviluppatore' },
    { username: 'sviluppatore', passwordHash, role: 'sviluppatore', location: null },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );

  console.log(`Utente pronto: ${user.username} (ruolo: ${user.role})`);
  console.log('Usa queste credenziali per entrare nell\'area Sviluppatore.');
  await mongoose.disconnect();
}

main().catch((err) => {
  console.error('Errore:', err.message);
  process.exit(1);
});
