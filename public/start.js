startStudio()
window.addEventListener('hashchange', openHash)
openHash()

if (!location.hash && !openingLink) showHome()
