import './style.css'

const container = document.querySelector<HTMLElement>('#game')!

async function open(): Promise<void> {
  if (new URLSearchParams(location.search).get('view') === 'witch') {
    const { openStudio } = await import('./studio')
    openStudio(container)
  } else {
    const { play } = await import('./game/play')
    play(container)
  }
}

open().catch((error: unknown) => {
  console.error(error)
  const message = document.createElement('p')
  message.className = 'hint'
  message.textContent = "The game couldn't start. It needs a browser with 3D graphics (WebGL) turned on."
  container.append(message)
})
