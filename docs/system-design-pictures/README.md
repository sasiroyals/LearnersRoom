# Shapes instead of boxes on the System Design canvas

Every part of a System Design simulation is now drawn as a small 3D object of its own kind, standing on the floor grid with its name beside it, instead of a box: a laptop and phone for clients, a gatehouse for the API gateway, a router splitting arrows for a load balancer, a server tower for services, a chip with a lightning bolt for caches, a cylinder for databases, envelopes on a conveyor belt for queues, ribbons of events for streams, an open crate of files for object storage, a globe with a pin for CDNs, gears (they turn while busy) for workers, a magnifier over pages for search, and a cloud for external services.

The drawings are inline SVG in `src/js/12-design.js` (`SD_ART`). Their faces are shaded from the kind colour, so day and dark mode both work. A busy, selected, warm or overloaded part lights up the spot on the floor under it.

![All shapes, day](1-all-shapes-day.jpg)
![All shapes, dark](2-all-shapes-dark.jpg)
![URL shortener](3-url-shortener-day.jpg)
![Notifications, dark](4-notifications-dark.jpg)
![Chat](5-chat-day.jpg)
![Playground, dark](6-playground-dark.jpg)
![News feed](7-news-feed-day.jpg)
