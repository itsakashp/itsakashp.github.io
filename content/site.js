// Your name, intro, contact links and the "fetch" panel.
//
// Change the words between the quotes, and keep the quotes and commas around them.

export default {
  name: 'Akash',

  // The terminal prompt, shown as akash@arch
  user: 'akash',
  host: 'arch',

  title: 'Passionate about computers and the science behind them',
  intro:
    "I build software, these days as a Software Development Engineer at Mobileum Technologies. Get me started on computers and I'll talk for hours.",

  // Short facts under your intro. Add or remove as many as you like.
  facts: [
    ['heroes', 'My Dad, Ken Thompson, Alan Turing and more'],
    ['songs', 'Numb, Lose Yourself, Eye of the Tiger and more'],
    ['movies', 'Fight Club, The Dark Knight, Whiplash and more'],
    ['sports', 'cricket, volleyball, badminton and table tennis'],
  ],

  // Give an entry "copy: true" to add a copy button, which is handy for an email address.
  contact: [
    { label: 'Email', text: 'akash.pn@hotmail.com', link: 'mailto:akash.pn@hotmail.com', copy: true },
    { label: 'GitHub', text: 'itsakashp', link: 'https://github.com/itsakashp' },
    { label: 'LinkedIn', text: 'akashp33', link: 'https://www.linkedin.com/in/akashp33/' },
  ],

  // What "fetch" prints in the terminal. Nothing here is read from your computer.
  // The site counts your heroes, songs, books and movies, and adds the theme, by itself.
  fetch: [
    ['OS', 'Arch Linux'],
    ['Uptime', 'hours, when the topic is computers'],
  ],
  quote: 'Steve Jobs: "The only way to do great work is to love what you do."',
};
