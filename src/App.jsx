import { HashRouter, Route, Routes, useMatch } from 'react-router'
import { MotionConfig } from 'motion/react'
import TabBar from './components/TabBar.jsx'
import Home from './pages/Home.jsx'
import Section from './pages/Section.jsx'
import Study from './pages/Study.jsx'
import Learn from './pages/Learn.jsx'
import Mock from './pages/Mock.jsx'
import Search from './pages/Search.jsx'
import Grammar from './pages/Grammar.jsx'
import GrammarPoint from './pages/GrammarPoint.jsx'
import Readings from './pages/Readings.jsx'
import Reading from './pages/Reading.jsx'
import Settings from './pages/Settings.jsx'
import Slang from './pages/Slang.jsx'
import SlangPractice from './pages/SlangPractice.jsx'
import Account from './pages/Account.jsx'
import Progress from './pages/Progress.jsx'
import { isActive, useAccount } from './lib/account'
import { UpdateBanner } from './components/Update.jsx'
import { useStudyClock } from './lib/clock'

function Shell() {
  const studying = useMatch('/s/:deck/estudiar')
  const learning = useMatch('/s/:deck/aprender')
  const mock = useMatch('/simulacro')
  const reading = useMatch('/lecturas/:id')
  const slang = useMatch('/slang/practicar')
  const full = studying || learning || mock || reading || slang
  useStudyClock(Boolean(full))
  return (
    <>
      {!full && <TabBar />}
      <main className={full ? '' : 'pb-[calc(5.5rem+env(safe-area-inset-bottom))] lg:pb-0 lg:pl-24'}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/s/:deck" element={<Section />} />
          <Route path="/s/:deck/estudiar" element={<Study />} />
          <Route path="/s/:deck/aprender" element={<Learn />} />
          <Route path="/simulacro" element={<Mock />} />
          <Route path="/buscar" element={<Search />} />
          <Route path="/gramatica" element={<Grammar />} />
          <Route path="/gramatica/:id" element={<GrammarPoint />} />
          <Route path="/lecturas" element={<Readings />} />
          <Route path="/lecturas/:id" element={<Reading />} />
          <Route path="/slang" element={<Slang />} />
          <Route path="/slang/practicar" element={<SlangPractice />} />
          <Route path="/ajustes" element={<Settings />} />
          <Route path="/progreso" element={<Progress />} />
          <Route path="*" element={<Home />} />
        </Routes>
      </main>
    </>
  )
}

function RequireAccount({ children }) {
  const account = useAccount()
  return isActive(account) ? children : <Account />
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <UpdateBanner />
      <HashRouter>
        <RequireAccount>
          <Shell />
        </RequireAccount>
      </HashRouter>
    </MotionConfig>
  )
}
