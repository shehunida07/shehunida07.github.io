// The homepage receipt: a small version of "Sa të kushton sporteli?", using the same formula.
const TRAVEL_MINUTES = 40;
const FARE = 80; // lek per trip
const HOURLY_WAGE = 90119 / 176; // gross monthly wage / working hours in a month

const byId = (id) => document.getElementById(id);
const lek = (amount) => `${Math.round(amount).toLocaleString("en-US")} lek`;

function duration(minutes) {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (!hours) return `${rest} min`;
  return rest ? `${hours} h ${rest} min` : `${hours} h`;
}

function update() {
  const wait = Number(byId("wait").value);
  const trips = Number(byId("trips").value);
  const minutes = (TRAVEL_MINUTES + wait) * trips;
  const value = (minutes / 60) * HOURLY_WAGE;
  const fares = FARE * trips;

  byId("waitOut").textContent = duration(wait);
  byId("tripsOut").textContent = trips;
  byId("wait").setAttribute("aria-valuetext", duration(wait));
  byId("time").textContent = duration(minutes);
  byId("value").textContent = lek(value);
  byId("fares").textContent = lek(fares);
  byId("total").textContent = lek(value + fares);
}

for (const id of ["wait", "trips"]) byId(id).addEventListener("input", update);
update(); // browsers may restore slider positions when the visitor comes back
