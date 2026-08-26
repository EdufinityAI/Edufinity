const LEARNER_ID_STORAGE_KEY = "edufinity.learner-id";

type StorageAdapter = Pick<Storage, "getItem" | "setItem">;

export class LearnerIdentityService {
  constructor(private readonly storage: StorageAdapter) {}

  getOrCreate(): string {
    const existingId = this.storage.getItem(LEARNER_ID_STORAGE_KEY);
    if (existingId) return existingId;

    const learnerId = `learner_${crypto.randomUUID()}`;
    this.storage.setItem(LEARNER_ID_STORAGE_KEY, learnerId);
    return learnerId;
  }
}
