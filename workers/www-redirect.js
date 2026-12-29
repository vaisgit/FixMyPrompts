export default {
  fetch(request) {
    const destination = new URL(request.url);
    if (destination.hostname !== 'www.fixmyprompts.com') {
      return new Response('Not found', { status: 404 });
    }

    destination.protocol = 'https:';
    destination.hostname = 'fixmyprompts.com';
    destination.port = '';
    return Response.redirect(destination, 308);
  },
};
