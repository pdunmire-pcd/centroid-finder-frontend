import { describe, expect, it } from 'vitest'
import { isMultiObjectCsv, parseMultiTrackCsv } from '../../src/centroid/engine'
import type { TrackPoint } from '../../src/types'

const pt = (seconds: number, x: number, y: number): TrackPoint => ({ seconds, x, y })

describe('isMultiObjectCsv', () => {
  it('is true for seconds,id,x,y rows (4 columns)', () => {
    expect(isMultiObjectCsv('0.000,1,217,424\n0.000,2,640,310\n')).toBe(true)
  })

  it('is false for a normal seconds,x,y CSV (3 columns)', () => {
    expect(isMultiObjectCsv('0.000,217,424\n')).toBe(false)
  })

  it('is false for a CSV with speed and direction (5 columns)', () => {
    expect(isMultiObjectCsv('0.000,217,424,-1.0,-1.0\n')).toBe(false)
  })

  it('looks past a header and blank lines to the first data row', () => {
    expect(isMultiObjectCsv('\nseconds,id,x,y\n0.000,1,217,424\n')).toBe(true)
  })

  it('is false for an empty CSV', () => {
    expect(isMultiObjectCsv('')).toBe(false)
  })
})

describe('parseMultiTrackCsv', () => {
  it('groups the rows by object id, object 1 first', () => {
    // object 2 shows up first in the file, but still comes second
    const text = '0.000,2,50,60\n0.000,1,10,20\n0.040,2,51,61\n0.040,1,11,21\n'
    expect(parseMultiTrackCsv(text)).toEqual([
      [pt(0, 10, 20), pt(0.04, 11, 21)],
      [pt(0, 50, 60), pt(0.04, 51, 61)],
    ])
  })

  it('keeps -1,-1 rows, so "not found" frames still count', () => {
    expect(parseMultiTrackCsv('0.000,1,-1,-1\n0.000,2,5,6\n')).toEqual([[pt(0, -1, -1)], [pt(0, 5, 6)]])
  })

  it('skips a header, blank lines and Windows line endings', () => {
    expect(parseMultiTrackCsv('seconds,id,x,y\r\n\r\n0.000,1,10,20\r\n')).toEqual([[pt(0, 10, 20)]])
  })

  it('gives no objects for an empty CSV', () => {
    expect(parseMultiTrackCsv('')).toEqual([])
  })
})
