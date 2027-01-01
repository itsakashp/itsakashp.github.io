// Your story, hobbies, photos and what you're up to now.
// Any part you leave as [] is hidden.

export default {
  // The note on the wallpaper shows the first three of these.
  now: {
    updated: '1 January 2027',
    items: [
      'Building software projects, a little at random',
      'Trying to find my path',
      'Getting into table tennis',
    ],
  },

  // Oldest first. "when" can be a year, an age or a short word.
  story: [
    {
      when: 'First',
      text: "It all started with my brother's ViewSonic desktop, which could boot both Windows and Fedora. I loved how one machine could do so much.",
    },
    {
      when: 'Then',
      text: 'My first laptop was a Wespro mini, with Windows CE 6.0 and 128 MB of RAM. I spent a lot of time on it, mastering everyday computing and the office suite.',
    },
    {
      when: 'Later',
      text: 'I got the ViewSonic desktop, with Windows XP, and after that bought a Dell Inspiron 5577 gaming laptop.',
    },
    {
      when: 'School',
      text: 'I fell in love with computers, and scored 100% in Computer Science in both my 10th and 12th board exams.',
    },
    {
      when: 'BTech',
      text: 'I completed my BTech in Computer Science Engineering.',
    },
    {
      when: 'Now',
      text: 'I work at Mobileum Technologies as a Software Development Engineer.',
    },
  ],

  // "note" is optional.
  hobbies: [
    { name: 'Cricket' },
    { name: 'Volleyball' },
    { name: 'Badminton' },
    { name: 'Table tennis', note: 'My newest one. I started recently.' },
  ],

  // To show photos, add lines like { src: 'assets/img/trip.jpg', caption: 'A trip with friends' },
  photos: [],
};
