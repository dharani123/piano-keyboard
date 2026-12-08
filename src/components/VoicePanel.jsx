import { VOICE_SETS, setOfVoice, familiesOf } from '../audio/voices.js';

// The voice: a sound set, then one of its instruments, grouped by General MIDI family (the user,
// 2026-12-07: the sampled instruments replaced the twelve voice buttons and their Shift+1 to =
// keys). playSlotRef: a spot under the dropdowns where the open song puts a second Start/Stop button.
export default function VoicePanel({ voiceId, onSelect, playSlotRef }) {
  const set = setOfVoice(voiceId);
  // a new set keeps the same instrument when it has one (FluidR3 Violin → Musyng Kite Violin)
  const pickSet = id => {
    const next = VOICE_SETS.find(s => s.id === id);
    const name = voiceId.split('/').pop();
    onSelect((next.instruments.find(i => i.id.split('/').pop() === name) ?? next.instruments[0]).id);
  };
  return (
    <div className="panel voice-panel">
      <div className="panel-title">Voice</div>
      <div className="voice-pickers">
        <label className="voice-pick">
          <span>Sound set</span>
          <select value={set.id} onChange={e => pickSet(e.target.value)}>
            {VOICE_SETS.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </label>
        <label className="voice-pick">
          <span>Instrument</span>
          <select value={voiceId} onChange={e => onSelect(e.target.value)}>
            {familiesOf(set).map(({ family, instruments }) => (family
              ? (
                <optgroup key={family} label={family}>
                  {instruments.map(i => <option key={i.id} value={i.id}>{i.name}</option>)}
                </optgroup>
              )
              : instruments.map(i => <option key={i.id} value={i.id}>{i.name}</option>)))}
          </select>
        </label>
      </div>
      <div className="play-slot" ref={playSlotRef} />
    </div>
  );
}
