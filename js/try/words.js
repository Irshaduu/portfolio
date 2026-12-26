// The words and the colours of Word Hunt's board: for its own page (word-hunt.js), and for the round on the
// front page (js/round.js).

export const WORDS = 'minutes soft could part down markets ray close tourism request point user mind step regular page server firm people deals wine studies rates skin third dining choice boards allowed simple web sunday public dollars digital players village title own moment tuesday been river monkey window garden rocket silver banana pocket summer yellow engine'.split(' ');
export const COLOURS = ['#ff6fb1', '#ffb14f', '#5fdfe6', '#86b1ff', '#c49bff', '#6fe6ac', '#ff8080', '#ffdc6b'];

export const mix = (list, random = Math.random) => { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
export const between = (a, b, random = Math.random) => a + random() * (b - a);
