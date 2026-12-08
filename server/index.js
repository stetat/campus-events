import express from 'express';
import cors from 'cors';

const app = express();
app.use(cors({ origin: 'http://localhost:4200' }));
app.use(express.json());

let events = [
  {
    id: 1,
    title: 'Welcome party for Erasmus students',
    description: 'Meet the other exchange students, eat pizza and get your welcome pack.',
    date: '2026-10-15T18:00',
    location: 'Main hall, building A',
    capacity: 120,
  },
  {
    id: 2,
    title: 'Hackathon: apps for the city',
    description: 'Build an app that makes life in Kraków easier. Teams of 3 to 5, prizes for the top three.',
    date: '2026-11-07T09:00',
    location: 'Lab 204',
    capacity: 40,
  },
  {
    id: 3,
    title: 'Board game night',
    description: 'Bring your favourite game or learn a new one. Beginners welcome.',
    date: '2026-10-22T19:00',
    location: 'Student club',
    capacity: 30,
  },
];
let nextId = 4;

function validateEvent(body) {
  const now = new Date();

  if (typeof body.title !== 'string' || body.title.trim().length < 3 || body.title.trim().length > 120) {
    return 'title must have at least 3 characters and at most 120 characters';
  }
  if (typeof body.date !== 'string' || new Date(body.date) < now ||Number.isNaN(Date.parse(body.date))) {
    return 'date must be a valid date in the future, e.g. ' + now;
  }
  if (!Number.isInteger(body.capacity) || body.capacity < 1) {
    return 'capacity must be a whole number greater than 0';
  }
  if(body.location.trim().length > 100) {
    return 'location must be at most 100 characters';
  }
  if(body.description.trim().length > 1000) {
    return 'description must be at most 1000 characters';
  }
  return null;
}

function toEvent(id, body) {
  return {
    id,
    title: body.title.trim(),
    description: body.description ?? '',
    date: body.date,
    location: body.location ?? '',
    capacity: body.capacity,
  };
}


app.get('/api/events', (req, res) => {
  const from = req.query.from ? new Date(req.query.from) : null;
  const sort = String(req.query.sort ?? '').toLowerCase();
  const q = String(req.query.q ?? '').toLowerCase();

  let result = events
    .filter((e) => e.title.toLowerCase().includes(q))
  
  if(from) {
    result = result.filter((e) => new Date(e.date) > from);
  }

  if(sort == 'title') {
    result = result.sort((a, b) => a.title.localeCompare(b.title));
  } else {
    result = result.sort((a, b) => a.date.localeCompare(b.date));
  }

  res.json(result);
});

app.get('/api/events/:id', (req, res) => {
  const event = events.find((e) => e.id === Number(req.params.id));
  if (!event) {
    return res.status(404).json({ error: 'Event not found' });
  }
  res.json(event);
});

app.post('/api/events', (req, res) => {
  const error = validateEvent(req.body);
  if (error) {
    return res.status(400).json({ error });
  }
  const event = toEvent(nextId++, req.body);
  events.push(event);
  res.status(201).json(event);
});

app.put('/api/events/:id', (req, res) => {
  const index = events.findIndex((e) => e.id === Number(req.params.id));
  if (index === -1) {
    return res.status(404).json({ error: 'Event not found' });
  }
  const error = validateEvent(req.body);
  if (error) {
    return res.status(400).json({ error });
  }
  events[index] = toEvent(events[index].id, req.body);
  res.json(events[index]);
});

app.delete('/api/events/:id', (req, res) => {
  const before = events.length;
  events = events.filter((e) => e.id !== Number(req.params.id));
  if (events.length === before) {
    return res.status(404).json({ error: 'Event not found' });
  }
  res.status(204).end();
});

app.get('/api/stats', (req, res) => {
  const count = events.length;
  const now = new Date();

  const totalCapacity = events.reduce((sum, cur) => {
    return sum + cur.capacity;
}, 0)

  const nextEvent = events.filter((e) => new Date(e.date) > now).reduce((earliest, current) => {
    if (!earliest) return current;
    return new Date(current.date) < new Date(earliest.date) ? current : earliest;
}, null);

  const response = {
    "count": count,
    "totalCapacity": totalCapacity,
    "nextEvent": nextEvent
  }

  res.json(response);
});

app.listen(3000, () => {
  console.log('API running on http://localhost:3000');
});
