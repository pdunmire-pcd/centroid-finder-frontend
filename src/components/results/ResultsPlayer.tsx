import { useMemo, useState } from 'react'
import { Box, Paper, Stack, Typography } from '@mui/material'
import { TrajectoryCanvas } from '../shared/TrajectoryCanvas'
import type { TrackPoint } from '../../types'
import { monoFontFamily } from '../../theme'
import { formatSeconds, formatSpeed } from './format'
import { hasSpeedData, isTracked, pointIndexAt } from './trackData'

type ResultsPlayerProps = {
  videoUrl: string
  filename: string
  points: TrackPoint[]
  /** two-color results: one list of points per object (object 1 first). Leave out for one object. */
  objects?: TrackPoint[][]
  currentTime: number
  /** the callback ref from useVideoTime */
  videoRef: (element: HTMLVideoElement | null) => void
}

/** Path colors for each object: cyan for object 1, yellow for object 2. Both stand out on most videos. */
const OBJECT_COLORS = ['#00e5ff', '#ffd600', '#ff4081']

// The video with the tracked path drawn on top, plus a readout of the
// current frame underneath. With several objects, each path gets its own color.
export function ResultsPlayer({ videoUrl, filename, points, objects, currentTime, videoRef }: ResultsPlayerProps) {
  // The video's real pixel size. The CSV uses these pixel coordinates, so the
  // canvas must be the same size for the path to line up. CSS then scales
  // the video and the canvas together.
  const [size, setSize] = useState<{ width: number; height: number } | null>(null)

  const index = pointIndexAt(points, currentTime)
  const point = index >= 0 ? points[index] : null
  // Old results only have seconds,x,y: then the SPEED readout is hidden.
  // useMemo so we only check the rows when a new CSV arrives, not every frame.
  const showSpeed = useMemo(() => hasSpeedData(points), [points])
  // Draw every object's path; a normal result is just one object
  const paths = objects && objects.length > 1 ? objects : [points]
  const isMulti = paths.length > 1

  return (
    <Paper sx={{ overflow: 'hidden' }}>
      <Box sx={{ position: 'relative', bgcolor: 'common.black', lineHeight: 0 }}>
        <Box
          component="video"
          ref={videoRef}
          src={videoUrl}
          controls
          preload="metadata"
          playsInline
          aria-label={`Video ${filename} with the tracked path drawn on top`}
          data-cy="results-video"
          onLoadedMetadata={(e) => {
            const v = e.currentTarget
            setSize({ width: v.videoWidth, height: v.videoHeight })
          }}
          // width 100% + automatic height keeps the video's shape, so the
          // canvas (stretched over the same box) lines up exactly
          sx={{ width: '100%', height: 'auto', display: 'block' }}
        />
        {/* The canvas ignores the mouse, so the video controls still work */}
        {/* one canvas per object, stacked on top of each other, each in its own color */}
        {size &&
          paths.map((objectPoints, i) => (
            <TrajectoryCanvas
              key={i}
              width={size.width}
              height={size.height}
              points={objectPoints}
              currentTime={currentTime}
              color={OBJECT_COLORS[i % OBJECT_COLORS.length]}
            />
          ))}
      </Box>

      {/* aria-live="off": it changes 25 times a second, too often to read aloud */}
      <Stack
        direction="row"
        spacing={3}
        aria-live="off"
        data-cy="current-readout"
        sx={{ px: 2, py: 1, fontFamily: monoFontFamily, fontSize: 13, flexWrap: 'wrap', rowGap: 0.5 }}
      >
        <span>
          <Typography component="span" variant="caption" color="text.secondary">
            TIME{' '}
          </Typography>
          <span data-cy="readout-time">{formatSeconds(currentTime)}</span>
        </span>
        <span>
          <Typography component="span" variant="caption" color="text.secondary">
            FRAME{' '}
          </Typography>
          {index >= 0 ? index + 1 : '–'} / {points.length}
        </span>
        {isMulti ? (
          // one X, Y per object, with a dot in that object's path color (the dot is the legend)
          paths.map((objectPoints, i) => (
            <span key={i} data-cy={`readout-object-${i + 1}`}>
              <Box
                component="span"
                aria-hidden="true"
                sx={{ display: 'inline-block', width: 10, height: 10, borderRadius: '50%', mr: 0.75, bgcolor: OBJECT_COLORS[i % OBJECT_COLORS.length] }}
              />
              <Typography component="span" variant="caption" color="text.secondary">
                OBJECT {i + 1}{' '}
              </Typography>
              {formatPosition(objectPoints, currentTime)}
            </span>
          ))
        ) : (
          <span>
            <Typography component="span" variant="caption" color="text.secondary">
              X, Y{' '}
            </Typography>
            {point && isTracked(point) ? `${point.x}, ${point.y}` : point ? 'no match' : '–'}
          </span>
        )}
        {showSpeed && (
          <span>
            <Typography component="span" variant="caption" color="text.secondary">
              SPEED{' '}
            </Typography>
            <span data-cy="readout-speed">{formatSpeed(point)}</span>
          </span>
        )}
      </Stack>
    </Paper>
  )
}

// "x, y" for the point at this time, "no match" when the object wasn't found, "–" when there's no row
function formatPosition(points: TrackPoint[], time: number): string {
  const index = pointIndexAt(points, time)
  if (index < 0) return '–'
  const point = points[index]
  return isTracked(point) ? `${point.x}, ${point.y}` : 'no match'
}
