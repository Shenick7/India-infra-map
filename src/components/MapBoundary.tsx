import { Component, type ReactNode } from 'react'

interface State {
  failed: boolean
}

/** Keeps the rest of the app usable if the map cannot render (old browser, blocked tiles, GPU errors). */
export class MapBoundary extends Component<{ children: ReactNode }, State> {
  state: State = { failed: false }

  static getDerivedStateFromError(): State {
    return { failed: true }
  }

  render() {
    if (this.state.failed) {
      return (
        <div className="map-failed" role="alert">
          <h2>The map could not load</h2>
          <p>
            Every project is still available in the <a href="/projects">project directory</a>, with
            status, costs, timelines and sources.
          </p>
        </div>
      )
    }
    return this.props.children
  }
}
