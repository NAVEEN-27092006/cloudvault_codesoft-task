export function notFound(request, response) {
  response.status(404).json({ message: 'Route not found.' });
}

export function errorHandler(error, request, response, next) { // eslint-disable-line no-unused-vars
  console.error(error);
  response.status(500).json({ message: 'Something went wrong. Please try again.' });
}

