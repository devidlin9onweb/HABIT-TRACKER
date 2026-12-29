if (!sessionStorage.getItem('seenHero') && !location.hash) {  sessionStorage.setItem('seenHero', '1');
  location.replace('hero.html');
}
