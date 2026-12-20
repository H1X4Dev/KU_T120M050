# Mini CRM

Angular programa įmonių ir jų kontaktinių asmenų registravimui, saugojimui Firebase Realtime Database duomenų bazėje bei peržiūrai naršyklėje su vartotojų autentifikacija per Firebase Authentication.

## Paleidimas

```bash
npm install
npm start
```

Atidarykite http://localhost:4200/. Produkcijos versija: `npm run build`.

## Firebase konfigūracija

- Projektas: `mini-crm-ku`
- Autentifikacija: **Firebase Authentication** (el. paštas ir slaptažodis)
- Duomenų bazė: **Firebase Realtime Database** (`https://mini-crm-ku-default-rtdb.europe-west1.firebasedatabase.app`, `europe-west1`)
- Kliento konfigūracija: `src/app/firebase.config.ts`
- Saugumo taisyklės: `database.rules.json` (prieiga prie `/companies` leidžiama tik prisijungusiems vartotojams — `auth != null`; diegiama `npx -y firebase-tools@latest deploy --only auth,database`)

## Funkcionalumas

- **Vartotojų registracija ir prisijungimas (`/register`, `/login`)**: registracija, prisijungimas ir atsijungimas el. paštu bei slaptažodžiu, validacija, aiškūs klaidų pranešimai.
- **Prieigos apsauga**: įmonių sąrašas (`/`) ir naujos įmonės registracija (`/companies/new`) pasiekiami tik prisijungus; duomenys iš Firebase Realtime Database užkraunami tik po sėkmingo prisijungimo ir išvalomi atsijungus.
- **Įmonių registracija ir sąrašas**: krovimo/užkrovimo būsenos, sėkmės ir klaidų pranešimai (ryšio klaidos, trūkstančios teisės, nepavykęs įrašymas/užkrovimas), realaus laiko duomenų atvaizdavimas ir įrašų šalinimas.
