// The people you look up to. Only "name" is required.
//
//   why     Why this person matters to you, in your own words. With null, nothing is shown.
//   quote   A short line of theirs that you come back to.
//   link    Where to read more, such as their page on Tech Legends.
//   photo   An image in assets/img/. With null, the site draws a portrait.
//   credit  Who took the photo, and its licence. Links work here: [name](https://...).
//           Use photos you're allowed to share. Wikimedia Commons lists the licence of each one.
//   pinned  true puts the photo on the wallpaper. The first four pinned heroes are shown there.

export default [
  {
    name: 'My Dad',
    why: 'For his discipline, ethics and values.',
    photo: null,
    pinned: true,
  },
  {
    name: 'Ken Thompson',
    known: 'Created Unix with Dennis Ritchie, and later helped create the Go language',
    why: null,
    photo: 'assets/img/heroes/ken-thompson.jpg',
    credit: 'Photo: [A.C.Diller](https://commons.wikimedia.org/wiki/File:Ken_Thompson,_2019.jpg), [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)',
    link: 'https://techlegends.onrender.com/legends/ken-thompson',
    pinned: true,
  },
  {
    name: 'Alan Turing',
    known: 'Laid the foundations of computer science and helped break the Enigma cipher',
    why: null,
    photo: 'assets/img/heroes/alan-turing.jpg',
    credit: 'Photo: [Elliott & Fry, 1951](https://commons.wikimedia.org/wiki/File:Alan_turing_header.jpg), public domain',
    link: 'https://techlegends.onrender.com/legends/alan-turing',
    pinned: true,
  },
  {
    name: 'Bjarne Stroustrup',
    known: 'Created C++',
    why: null,
    photo: 'assets/img/heroes/bjarne-stroustrup.jpg',
    credit: 'Photo: [Victor Zavyalov, ICPCNews](https://commons.wikimedia.org/wiki/File:Bjarne_Stroustrup_%282013%29.jpg), [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/)',
    link: 'https://techlegends.onrender.com/legends/bjarne-stroustrup',
    pinned: true,
  },
  {
    name: 'Linus Torvalds',
    known: 'Created the Linux kernel and Git',
    why: null,
    photo: 'assets/img/heroes/linus-torvalds.jpg',
    credit: 'Photo: [Krd, cropped by Von Sprat](https://commons.wikimedia.org/wiki/File:LinuxCon_Europe_Linus_Torvalds_03_%28cropped%29.jpg), [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)',
    link: 'https://techlegends.onrender.com/legends/linus-torvalds',
    pinned: false,
  },
  {
    name: 'Albert Einstein',
    known: 'Developed the theory of relativity',
    why: null,
    photo: 'assets/img/heroes/albert-einstein.jpg',
    credit: 'Photo: [Oren Jack Turner, 1947](https://commons.wikimedia.org/wiki/File:Albert_Einstein_Head_cleaned.jpg), public domain',
    link: 'https://en.wikipedia.org/wiki/Albert_Einstein',
    pinned: false,
  },
  {
    name: 'Dennis Ritchie',
    known: 'Created the C language, and Unix with Ken Thompson',
    why: null,
    photo: 'assets/img/heroes/dennis-ritchie.jpg',
    credit: 'Photo: [Denise Panyik-Dale](https://commons.wikimedia.org/wiki/File:Dennis_Ritchie_2011.jpg), [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/)',
    link: 'https://techlegends.onrender.com/legends/dennis-ritchie',
    pinned: false,
  },
];
