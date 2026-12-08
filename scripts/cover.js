// Move between the cover and traveler selection without resetting a trip.
const coverPage = document.getElementById('cover');
const gamePage = document.querySelector('.app');
document.getElementById('enter-travelers').addEventListener('click', () => {
  coverPage.hidden = true;
  gamePage.hidden = false;
});
document.querySelector('.app .brand').addEventListener('click', event => {
  event.preventDefault();
  if (!document.getElementById('welcome').hidden) {
    gamePage.hidden = true;
    coverPage.hidden = false;
  }
});

document.getElementById('back-to-cover').addEventListener('click', () => {
  gamePage.hidden = true;
  coverPage.hidden = false;
});
