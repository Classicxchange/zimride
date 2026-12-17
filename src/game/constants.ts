import { SEGMENT_LENGTH } from './track'

export const LAPS = 3
export const WIDTH = 960
export const HEIGHT = 540

export const STEP = 1 / 60
export const MAX_SPEED = SEGMENT_LENGTH / STEP
export const BOOST_SPEED = MAX_SPEED * 1.45
export const NITRO_SPEED = MAX_SPEED * 1.8
export const NITRO_FIRST_AT = 20 // seconds into the race
export const NITRO_EVERY = 40 // seconds after one is used
export const NITRO_DURATION = 3.2
export const REVERSE_SPEED = MAX_SPEED * 0.4
export const ACCEL = MAX_SPEED / 5
export const BRAKING = MAX_SPEED
export const DECEL = MAX_SPEED / 5
export const OFFROAD_DECEL = MAX_SPEED / 2
export const OFFROAD_LIMIT = MAX_SPEED / 4
export const CENTRIFUGAL = 0.3
export const CAMERA_HEIGHT = 1000
export const FOV = 100
export const CAMERA_DEPTH = 1 / Math.tan(((FOV / 2) * Math.PI) / 180)
export const PLAYER_Z = CAMERA_HEIGHT * CAMERA_DEPTH
export const DRAW_DISTANCE = 280
export const CAR_SCALE = 1.6
export const FOG_DENSITY = 5

// Collision sizes
export const CAR_HALF_LEN = 80
export const CAR_HALF_WIDTH = 0.105
export const CAR_GAP = 190 // minimum bumper-to-bumper distance between cars
export const CAR_LATERAL = 0.21
