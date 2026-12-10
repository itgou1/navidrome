import ReactJkMusicPlayer from 'navidrome-music-player'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import config, { shareInfo } from '../config'
import { shareCoverUrl, shareDownloadUrl, shareStreamUrl } from '../utils'
import VolumeControl from './VolumeControl'

import { makeStyles } from '@material-ui/core/styles'
import ShareLyrics from './ShareLyrics'
import './share-player.css'

// How long the download button stays inert after a click. The browser needs a
// moment to show its own download UI; until then the page looks unresponsive.
export const DOWNLOAD_FEEDBACK_MS = 5000

const useStyle = makeStyles({
  player: {
    WebkitTapHighlightColor: 'transparent',
    '&:focus:not(:focus-visible), & :focus:not(:focus-visible)': {
      outline: 'none',
    },
    '& button:focus-visible, & [role="slider"]:focus-visible': {
      outline: '2px solid var(--share-lyric-active)',
      outlineOffset: -2,
    },
    '& button:active, & .react-jinke-music-player-mobile-toggle .group:active svg, & .items .item:active svg':
      {
        opacity: 0.7,
      },
    '& .group .next-audio': {
      pointerEvents: (props) => props.single && 'none',
      opacity: (props) => props.single && 0.65,
    },
    '& .group.audio-download': {
      pointerEvents: (props) => props.downloading && 'none',
      opacity: (props) => props.downloading && 0.65,
    },
  },
})

const SharePlayer = () => {
  const [downloading, setDownloading] = useState(false)
  const timer = useRef(null)
  const [container, setContainer] = useState(null)
  const getContainer = useCallback(() => container, [container])
  const [playback, setPlayback] = useState({
    trackId: shareInfo?.tracks[0]?.id,
    currentTime: 0,
  })
  const updatePlayback = useCallback((info) => {
    setPlayback({ trackId: info.trackId, currentTime: info.currentTime || 0 })
  }, [])
  const player = useRef(null)
  const classes = useStyle({
    single: shareInfo?.tracks.length === 1,
    downloading,
  })

  useEffect(() => () => clearTimeout(timer.current), [])

  const list = useMemo(
    () =>
      shareInfo?.tracks.map((s) => {
        return {
          trackId: s.id,
          name: s.title,
          musicSrc: shareStreamUrl(s.id),
          cover: shareCoverUrl(s.id, true),
          singer: s.artist,
          duration: s.duration,
        }
      }),
    [],
  )
  // An anchor, not a navigation: the service worker's NavigationRoute would
  // intercept the streamed archive and fail it.
  const customDownloader = useCallback(() => {
    const link = document.createElement('a')
    link.href = shareDownloadUrl(shareInfo?.id)
    link.download = ''
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)

    setDownloading(true)
    clearTimeout(timer.current)
    timer.current = setTimeout(
      () => setDownloading(false),
      DOWNLOAD_FEEDBACK_MS,
    )
  }, [])
  // Not audio.volume: the player would keep a stale volume and restore it after a pause
  const setVolume = useCallback(
    (volume) => player.current?.setAudioVolume(volume),
    [],
  )
  const setMuted = useCallback((muted) => {
    if (player.current) player.current.audio.muted = muted
  }, [])
  const options = {
    audioLists: list,
    mode: 'full',
    toggleMode: false,
    mobileMediaQuery: '',
    showDownload: shareInfo?.downloadable && config.enableDownloads,
    showReload: false,
    showMediaSession: true,
    theme: 'dark',
    showThemeSwitch: false,
    restartCurrentOnPrev: true,
    remove: false,
    spaceBar: true,
    volumeFade: { fadeIn: 200, fadeOut: 200 },
    sortableOptions: { delay: 200, delayOnTouchOnly: true },
    extendsContent: (
      <VolumeControl onVolumeChange={setVolume} onMutedChange={setMuted} />
    ),
  }
  return (
    <div ref={setContainer}>
      {container && (
        <>
          <ReactJkMusicPlayer
            {...options}
            ref={player}
            className={classes.player + ' share-player'}
            customDownloader={customDownloader}
            getContainer={getContainer}
            onAudioProgress={updatePlayback}
            onAudioPlay={updatePlayback}
            onAudioSeeked={updatePlayback}
            onAudioPlayTrackChange={(playId, tracks) => {
              const track = tracks.find(
                (item) => item.__PLAYER_KEY__ === playId,
              )
              setPlayback({ trackId: track?.trackId, currentTime: 0 })
            }}
          />
          <ShareLyrics
            container={getContainer}
            lyrics={
              shareInfo?.tracks.find((track) => track.id === playback.trackId)
                ?.lyrics
            }
            currentTime={playback.currentTime}
          />
        </>
      )}
    </div>
  )
}

export default SharePlayer
