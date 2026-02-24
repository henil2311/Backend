const transitions = {
  OPEN: "IN_PROGRESS",
  IN_PROGRESS: "RESOLVED",
  RESOLVED: "CLOSED"
};

const isValidTransition = (oldStatus, newStatus) => {
  return transitions[oldStatus] === newStatus;
};

module.exports = isValidTransition;