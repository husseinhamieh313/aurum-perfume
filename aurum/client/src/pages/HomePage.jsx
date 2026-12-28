import React from 'react';
import Finder from '../components/Finder';
import Hero from '../components/Hero';
import Houses from '../components/Houses';
import Reviews from '../components/Reviews';
import Shelf from '../components/Shelf';
import { useStore } from '../context/StoreContext';
import { useAtCentre } from '../lib/motion';
import { HOUSE_ROOM, wearRoom } from '../lib/room';

const PROMISE = 'Authentic fragrances from verified sources. Discreet, insured delivery to your door. Rare and discontinued scents you won’t find elsewhere.';

function Promises() {
  const ref = useAtCentre(() => wearRoom(HOUSE_ROOM));
  return (
    <section ref={ref} className="promise wrap">
      <p>{PROMISE.split(' ').map((w, i) => <React.Fragment key={i}><span>{w}</span> </React.Fragment>)}</p>
    </section>
  );
}

export default function HomePage() {
  const { status, reload } = useStore();
  return (<>
    <Hero />
    {status === 'failed' && <div className="wrap state"><p>The shelf could not be loaded. The shop’s server may be off.</p><button type="button" className="btn" onClick={reload}>Try again</button></div>}
    <Finder />
    <Shelf />
    <Promises />
    <Houses />
    <Reviews heading="What customers say" />
  </>);
}
