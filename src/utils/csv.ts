import { Readable } from 'stream';
import csvParser from 'csv-parser';

/**
 * Parses a CSV file buffer into an array of raw objects.
 */
export const parseCsv = (buffer: Buffer): Promise<Record<string, string>[]> => {
  return new Promise((resolve, reject) => {
    const results: Record<string, string>[] = [];
    const stream = Readable.from(buffer);

    stream
      .pipe(csvParser())
      .on('data', (data) => results.push(data))
      .on('end', () => resolve(results))
      .on('error', (error) => reject(error));
  });
};
