/** Standard JSON envelope: { success, message, data } */
export const sendSuccess = (res, data = null, message = 'Success', status = 200) =>
  res.status(status).json({ success: true, message, data });

export const sendCreated = (res, data = null, message = 'Created successfully') => sendSuccess(res, data, message, 201);

export const sendError = (res, message, status = 500, errors = undefined) =>
  res.status(status).json({ success: false, message, data: null, ...(errors ? { errors } : {}) });

export const parsePagination = (query = {}, { defaultLimit = 20, maxLimit = 100 } = {}) => {
  const page = Math.max(1, parseInt(query.page, 10) || 1);
  const limit = Math.min(maxLimit, Math.max(1, parseInt(query.limit, 10) || defaultLimit));
  return { page, limit, skip: (page - 1) * limit };
};

/** Shape used for every list endpoint: data = { items, pagination }. */
export const paginated = (items, { page, limit }, total) => ({
  items,
  pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
});
