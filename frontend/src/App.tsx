import Header from './components/Layout/Header'
import ControlPanel from './components/Layout/ControlPanel'
import CanvasArea from './components/Layout/CanvasArea'
import InfoPanel from './components/Layout/InfoPanel'

export default function App() {
  return (
    <div className="h-screen flex flex-col overflow-hidden">
      <Header />
      <div className="flex flex-1 overflow-hidden">
        <ControlPanel />
        <CanvasArea />
        <InfoPanel />
      </div>
    </div>
  )
}
