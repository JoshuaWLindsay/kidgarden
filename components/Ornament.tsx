'use client';

import { useEffect, useState } from 'react';
import { Snowflake } from 'lucide-react';
import season from '@/public/garden-hub/season';
import { useGardenWorld } from './GardenWorld';

export default function Ornament({ color }: { color: 'red' | 'blue' }) {
  const { christmas } = useGardenWorld();
  const [visible, setVisible] = useState(false);
  const [message, setMessage] = useState('');
  useEffect(() => {
    setVisible(christmas && !season.found(color));
  }, [christmas, color]);
  useEffect(() => {
    if (!message) return;
    const timer = window.setTimeout(() => setMessage(''), 3200);
    return () => window.clearTimeout(timer);
  }, [message]);

  if (!christmas) return null;
  return <>
    {visible && <button className={`garden-ornament ${color}`} aria-label={`Collect the ${color} ornament`}
      onClick={() => {
        const saved = season.collect(color) || season.found(color);
        setVisible(false);
        setMessage(saved ? `The ${color} ornament is on your tree!` : 'You found an ornament! Saving is off.');
      }}>
      <Snowflake aria-hidden="true" />
    </button>}
    {message && <span className="garden-prize" role="status">{message}</span>}
  </>;
}
