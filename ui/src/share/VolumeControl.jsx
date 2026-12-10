import { useEffect, useRef, useState } from 'react'
import PropTypes from 'prop-types'
import { makeStyles } from '@material-ui/core/styles'
import Slider from '@material-ui/core/Slider'
import useMediaQuery from '@material-ui/core/useMediaQuery'
import ClickAwayListener from '@material-ui/core/ClickAwayListener'
import { GoMute, GoUnmute } from 'react-icons/go'

const LIGHT = '.react-jinke-music-player-main.light-theme &'
const muted = { color: 'hsla(0,0%,100%,.6)', [LIGHT]: { color: '#444' } }

const useStyle = makeStyles({
  row: {
    position: 'relative',
    order: 1,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    // Doubled to beat the player's `li { padding: 0 }` reset
    '&&': { padding: '4px 0' },
  },
  button: {
    cursor: 'pointer',
    background: 'none',
    border: 0,
    padding: 0,
    width: 44,
    height: 44,
    display: 'inline-grid',
    placeItems: 'center',
    borderRadius: '50%',
    fontSize: 18,
    '&:active': { backgroundColor: 'rgba(128,128,128,.18)' },
    ...muted,
  },
  level: {
    width: '4ch',
    textAlign: 'right',
    fontSize: 12,
    fontVariantNumeric: 'tabular-nums',
    ...muted,
  },
  slider: {
    flex: '0 1 120px',
    height: 4,
    padding: '13px 0',
    color: 'var(--share-lyric-active)',
  },
  rail: {
    height: 4,
    opacity: 1,
    backgroundColor: 'hsla(0,0%,100%,.6)',
    [LIGHT]: { backgroundColor: '#e9e9e9' },
  },
  track: {
    height: 4,
  },
  thumb: {
    width: 12,
    height: 12,
    marginTop: -4,
    marginLeft: -6,
  },
})

const SPACE_KEY_CODE = 32

// iPhone Safari locks audio.volume: it keeps a new value only until a later
// task reverts it, so the check must read it back asynchronously.
export const VOLUME_PROBE_MS = 100

const VolumeControl = ({ onVolumeChange, onMutedChange }) => {
  const classes = useStyle()
  const [adjustable, setAdjustable] = useState(true)
  const [volume, setVolume] = useState(1)
  const [isMuted, setMuted] = useState(false)
  const compact = useMediaQuery('(max-width: 767px)')
  const [expanded, setExpanded] = useState(false)
  const popover = compact && adjustable
  const button = useRef(null)

  useEffect(() => {
    const probe = document.createElement('audio')
    probe.volume = 0.5
    const timer = setTimeout(
      () => setAdjustable(probe.volume === 0.5),
      VOLUME_PROBE_MS,
    )
    return () => clearTimeout(timer)
  }, [])

  // The player toggles play on Space with a native listener on its root, which
  // a React handler cannot stop in time.
  useEffect(() => {
    const el = button.current
    const stopSpace = (e) => e.keyCode === SPACE_KEY_CODE && e.stopPropagation()
    el.addEventListener('keydown', stopSpace)
    return () => el.removeEventListener('keydown', stopSpace)
  }, [])

  const applyMuted = (value) => {
    setMuted(value)
    onMutedChange(value)
  }

  const handleChange = (_, value) => {
    setVolume(value)
    onVolumeChange(value)
    if (isMuted) applyMuted(false)
  }

  const label = isMuted ? 'Unmute' : 'Mute'
  const level = isMuted ? 0 : volume

  const muteButton = (
    <button
      ref={button}
      type="button"
      className={classes.button}
      onClick={() => (popover ? setExpanded(!expanded) : applyMuted(!isMuted))}
      title={popover ? 'Volume' : label}
      aria-expanded={popover ? expanded : undefined}
      aria-label={popover ? 'Volume' : label}
    >
      {level === 0 ? <GoMute /> : <GoUnmute />}
    </button>
  )

  return (
    <ClickAwayListener onClickAway={() => setExpanded(false)}>
      <li
        className={classes.row}
        onKeyDown={(event) => {
          if (event.key === 'Escape' && expanded) {
            setExpanded(false)
            button.current.focus()
          }
        }}
      >
        {muteButton}
        {adjustable && (!compact || expanded) && (
          <div
            className={compact ? 'share-volume-popup' : 'share-volume-inline'}
          >
            <Slider
              classes={{
                root: classes.slider,
                rail: classes.rail,
                track: classes.track,
                thumb: classes.thumb,
              }}
              value={level}
              onChange={handleChange}
              min={0}
              max={1}
              step={0.01}
              aria-label="Volume"
            />
            <span className={classes.level} aria-hidden="true">
              {Math.round(level * 100)}%
            </span>
          </div>
        )}
      </li>
    </ClickAwayListener>
  )
}

VolumeControl.propTypes = {
  onVolumeChange: PropTypes.func.isRequired,
  onMutedChange: PropTypes.func.isRequired,
}

export default VolumeControl
