/** The whole app as one import. Loading it is a visit: it reads the address and the saved day. */
import './install'
import './styles.css'

// Asks the browser not to clear the data when space runs low. It decides by itself.
void navigator.storage?.persist?.().catch(() => {})

export { App } from './App'
