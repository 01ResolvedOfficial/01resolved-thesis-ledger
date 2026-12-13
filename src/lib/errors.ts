export class PublishError extends Error {
  constructor(
    readonly status: number,
    message: string
  ) {
    super(message);
  }
}
