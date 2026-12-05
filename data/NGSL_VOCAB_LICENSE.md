# NGSL Flashcards data

Both copies of `ngsl_vocab.json` contain the first 300 headwords in the NGSL 1.2 SFI frequency ranking, in rank order. The Vietnamese glosses and bilingual example sentences were written for EnVi Speak. Each card teaches the sense used by its example. IPA is a broad US-English transcription adapted from CMUdict's ARPABET, with sense-specific readings for words such as *read*, *close* and *present*.

The New General Service List by Charles Browne, Brent Culligan and Joseph Phillips is licensed under CC BY-SA 4.0. EnVi Speak's adapted NGSL vocabulary files are distributed under the same license, with the CMUdict notice retained for its pronunciation data. [NGSL 1.2 and license](https://www.newgeneralservicelist.com/new-general-service-list) · [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) · [CMUdict license notice](CMUDICT_LICENSE.txt).

The canonical file is `data/ngsl_vocab.json`. The byte-identical copy at `public/data/ngsl_vocab.json` serves the app on localhost and deployments from Git. Keep IDs tied to headword rank. When publishing changes, update both copies and increment `vocabularyRevision` in `src/lib/vocabulary.ts`.
