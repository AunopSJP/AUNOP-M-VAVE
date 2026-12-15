'use client';

import React from 'react';
import { AppProvider, useApp } from '@/lib/store';
import { CoachView } from './coach/coach-view';
import { ControllerDock } from './controller-dock';
import { Header } from './header';
import { SoundLabView } from './lab/sound-lab-view';
import { LearnView } from './learn/learn-view';
import { GuidedTour, MidiModal, Toasts } from './overlays';
import { StudioView } from './studio/studio-view';
import { XoView } from './xo/xo-view';

function Shell() {
  const { tab } = useApp();
  return (
    <div className={`app-shell ${tab === 'xo' ? 'theme-xo' : ''}`} data-tab={tab}>
      <Header />
      <main id="main" className="app-main slim-scroll" aria-label="พื้นที่ทำงาน">
        <div key={tab} className="h-full animate-fade-in">
          {tab === 'learn' ? <LearnView /> : null}
          {tab === 'lab' ? <SoundLabView /> : null}
          {tab === 'studio' ? <StudioView /> : null}
          {tab === 'xo' ? <XoView /> : null}
          {tab === 'coach' ? <CoachView /> : null}
        </div>
      </main>
      <ControllerDock />
      <Toasts />
      <GuidedTour />
      <MidiModal />
    </div>
  );
}

export function StudioApp() {
  return (
    <AppProvider>
      <Shell />
    </AppProvider>
  );
}
