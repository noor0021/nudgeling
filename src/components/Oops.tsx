import { Component, type ReactNode } from 'react'
import { saveBackup } from '../files'
import { update } from '../store'
import { Biscuit } from './Biscuit'

/** If a screen breaks: nothing is lost, and there is a way back. */
export class Oops extends Component<{ children: ReactNode }, { broken: boolean }> {
  state = { broken: false }

  static getDerivedStateFromError() {
    return { broken: true }
  }

  render() {
    if (!this.state.broken) return this.props.children
    return (
      <main className="oops">
        <Biscuit scale={1.2} />
        <h1 className="title">Biscuit tripped</h1>
        <p>Not your fault. Everything you wrote is still here.</p>
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => {
            update((s) => {
              s.route = { name: 'today' }
              s.session = null
            })
            this.setState({ broken: false })
          }}
        >
          Back to today
        </button>
        <button type="button" className="link" onClick={saveBackup}>
          Save a backup
        </button>
      </main>
    )
  }
}
