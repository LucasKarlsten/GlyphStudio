// Original printable-ASCII artwork; no external assets required.
export const ICONS = Object.freeze({
  "Search": "    .----.      \n  .'      '.    \n /          \\   \n |          |   \n \\          /   \n  '._    _.'    \n     '--'\\\\     \n          \\\\    \n           \\\\   ",
  "Heart": "  .---.  .---.  \n /     \\/     \\ \n|              |\n|              |\n \\            / \n  \\          /  \n   '.      .'   \n     \\    /     \n      '\\/'      ",
  "Shield": "    .----.      \n .-'      '-.   \n |          |   \n |       /  |   \n |  \\   /   |   \n |   \\_/    |   \n  \\        /    \n   '.    .'     \n     '--'       ",
  "Globe": "    .------.    \n  .'  /  \\  '.  \n /   |    |   \\ \n|----+----+----|\n|    |    |    |\n|----+----+----|\n \\   |    |   / \n  '.  \\  /  .'  \n    '------'    ",
  "Code": "        /       \n    /  /   \\    \n   /  /     \\   \n  /  /       \\  \n <  /         > \n  \\  /       /  \n   \\/       /   \n    \\      /    \n       /        ",
  "Spark": "       |        \n       |        \n      / \\       \n    .'   '.     \n---<       >--- \n    '.   .'     \n      \\ /       \n       |        \n       |        ",
  "Folder": "                \n .----.         \n |    '-------. \n |            | \n |            | \n |            | \n |            | \n '------------' \n                ",
  "Terminal": " .------------. \n |            | \n | >          | \n |  >         | \n | >  _____   | \n |            | \n |            | \n '------------' \n                ",
  "Lock": "    .----.      \n   /      \\     \n   |      |     \n .-+------+-.   \n |          |   \n |    ()    |   \n |    ||    |   \n '----------'   \n                ",
  "Rocket": "       /\\       \n      /  \\      \n     | () |     \n     |    |     \n     |    |     \n    /|    |\\    \n   / '----' \\   \n      /\\        \n     /  \\       ",
  "Diamond": "       /\\       \n      /  \\      \n    .'    '.    \n   /        \\   \n  <          >  \n   \\        /   \n    '.    .'    \n      \\  /      \n       \\/       ",
  "Cube": "     +------+   \n    /      /|   \n   +------+ |   \n   |      | |   \n   |      | |   \n   |      | /   \n   +------+/    \n                \n                ",
  "Link": "    .----.      \n   /      \\     \n  |   .-----.   \n   \\ /     /    \n    /     /     \n   /     /      \n  '-----'       \n                \n                ",
  "Cloud": "      .---.     \n   .-'     '-.  \n  /           \\ \n |             |\n  \\           / \n   '---------'  \n                \n                \n                ",
  "Check": "                \n            /   \n           /    \n          /     \n  \\      /      \n   \\    /       \n    \\  /        \n     \\/         \n                ",
  "Signal": "                \n      .--.      \n    .'    '.    \n   /  .--.  \\   \n  /  /    \\  \\  \n     .--.       \n    /    \\      \n       o        \n                "
});
export function iconText(name) { if (!Object.hasOwn(ICONS,name)) throw new Error('Unknown icon: '+name); return ICONS[name]; }
