export class VideoProcessingLockLostError extends Error {
    constructor(videoId: string, cause: Error) {
        super(`The processing lock connection of video ${videoId} failed during its run`, {
            cause,
        });
        this.name = "VideoProcessingLockLostError";
    }
}
