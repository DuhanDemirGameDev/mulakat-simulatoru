import type { FaceLandmarker } from '@mediapipe/tasks-vision'

// The classic WASM loader uses a global factory while initializing.
let initializationQueue = Promise.resolve()

export function initializeFaceLandmarker(signal: AbortSignal): Promise<FaceLandmarker> {
  const initialization = initializationQueue.then(async () => {
    signal.throwIfAborted()
    const { FaceLandmarker, FilesetResolver } = await import('@mediapipe/tasks-vision')
    const assetRoot = `${import.meta.env.BASE_URL}mediapipe/`
    const fileset = await FilesetResolver.forVisionTasks(`${assetRoot}wasm`)
    signal.throwIfAborted()

    return FaceLandmarker.createFromOptions(fileset, {
      baseOptions: { modelAssetPath: `${assetRoot}face_landmarker.task` },
      runningMode: 'VIDEO',
      numFaces: 1,
      outputFaceBlendshapes: true,
      outputFacialTransformationMatrixes: true,
    })
  })
  initializationQueue = initialization.then(() => undefined, () => undefined)
  return initialization
}
