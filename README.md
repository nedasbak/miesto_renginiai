## Paleidimas

„MongoDB“ `127.0.0.1:27017`.

```bash

SERVERIO PALEIDIMAS

npm ci
npm run seed
npm start
```

`npm run seed` . `npm start` `npm run dev`.

Viešas renginių sąrašas [localhost:3000/renginiai](http://localhost:3000/renginiai)
Prisijungimas ir valdymas [localhost:3000](http://localhost:3000/)
Vartotojo registracija [localhost:3000/registracija](http://localhost:3000/registracija)

Administratorius `admin@example.test` `MiestoAdmin123!`
Vartotojas `vartotojas@example.test` `MiestoVartotojas123!`

## Duomenų modelis

| „MongoDB“ kolekcija | Paskirtis                                                                                                                                                  |
| ------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `users`             | Vardas, unikalus el. paštas, „bcrypt“ slaptažodžio maiša, rolė ir blokavimo būsena.                                                                        |
| `categories`        | Unikalūs renginių kategorijų pavadinimai.                                                                                                                  |
| `events`            | Renginio pavadinimas, laikas, vieta, nuotraukos failo vardas ir moderavimo būsena. Laukai `userId` ir `categoryId` nurodo renginio autorių bei kategoriją. |
| `ratings`           | Vienas įrašas kiekvienam žvaigždutės paspaudimui. Laukas `eventId` nurodo įvertintą renginį.                                                               |

## Nuotraukų, ženklo ir šrifto šaltiniai

- Viešo puslapio renginio nuotrauką fotografavo Valleluce. [Unsplash](https://unsplash.com/photos/crowd-gathered-for-an-outdoor-evening-festival-event-with-stage-fmrHu9fEK7Q)
- Koncerto publiką fotografavo Alex Bracken. [Unsplash](https://unsplash.com/photos/people-on-the-concert-photograph-RzULPgwqcuE)
- Logotipas sukurtas pritaikius [„Tabler Icons“ bilieto ženklą](https://tabler.io/icons/icon/ticket).
- Sąsajoje naudojamos [„Lucide“ piktogramos](https://lucide.dev/icons/).
- Šriftas „Manrope“. [Google Fonts](https://fonts.google.com/specimen/Manrope)
