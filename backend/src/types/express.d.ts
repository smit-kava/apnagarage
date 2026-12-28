declare namespace Express {
  export interface Request {
    user?: { userId: number; garageId: number; role: 'OWNER' | 'STAFF' };
  }
}
