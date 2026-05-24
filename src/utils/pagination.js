/**
 * Parse and apply cursor-based pagination parameters on a Mongoose query
 * @param {object} params Parameter payload
 * @param {object} params.model Mongoose model to query
 * @param {object} params.filter Base filter parameters (e.g., { roomId })
 * @param {string} [params.cursor] Cursor timestamp (ISO string)
 * @param {number} [params.limit=20] Number of documents to fetch
 * @param {string} [params.sortField='createdAt'] Field to sort and cursor-page by
 * @returns {Promise<object>} { results, nextCursor, hasMore }
 */
export const paginateCursor = async ({
  model,
  filter,
  cursor,
  limit = 20,
  sortField = 'createdAt',
}) => {
  const queryFilter = { ...filter };
  
  // Apply cursor filter if present
  if (cursor) {
    const cursorDate = new Date(cursor);
    if (!isNaN(cursorDate.getTime())) {
      queryFilter[sortField] = { $lt: cursorDate };
    }
  }

  // Fetch limit + 1 records to check if there is a next page
  const limitValue = parseInt(limit, 10) || 20;
  const results = await model.find(queryFilter)
    .sort({ [sortField]: -1 }) // Sort latest messages first
    .limit(limitValue + 1);

  const hasMore = results.length > limitValue;
  if (hasMore) {
    results.pop(); // Remove the extra record
  }

  // The next cursor is the sortField value of the oldest document in the page
  const nextCursor = results.length > 0 ? results[results.length - 1][sortField].toISOString() : null;

  return {
    results, // Keep descending (caller can reverse if they want chronological order)
    nextCursor: hasMore ? nextCursor : null,
    hasMore,
  };
};

export default paginateCursor;
