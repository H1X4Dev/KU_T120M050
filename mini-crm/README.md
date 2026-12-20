# Mini CRM

Angular programa įmonių ir jų kontaktinių asmenų registravimui, saugojimui Firebase Realtime Database duomenų bazėje bei peržiūrai naršyklėje.

## Paleidimas

```bash
npm install
npm start
```

Atidarykite http://localhost:4200/. Produkcijos versija: `npm run build`.

## Firebase Realtime Database

- Projektas: `mini-crm-ku`
- Duomenų bazė: `https://mini-crm-ku-default-rtdb.europe-west1.firebasedatabase.app` (`europe-west1`)
- Konfigūracija: `src/app/firebase.config.ts`
- Saugumo ir validacijos taisyklės: `database.rules.json` (diegiamos komanda `npx -y firebase-tools@latest deploy --only database`)

## Funkcionalumas

- **Įmonės registracija (`/companies/new`)**: reaktyvioji forma su validacija, vienu ar keliais kontaktiniais asmenimis, saugojimo indikatoriumi, sėkmės pranešimu bei klaidų apdorojimu.
- **Įmonių sąrašas (`/`)**: realaus laiko duomenų užkrovimas iš Firebase Realtime Database, krovimo ir užkrovimo būsenos atvaizdavimas, klaidų pranešimai su galimybe bandyti dar kartą ir įrašų šalinimas.
