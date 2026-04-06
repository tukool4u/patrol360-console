export const adoptionThresholds = {
    manager: { active: 10, low: 1 },       // shifts in 30 days
    scheduler: { active: 5, low: 1 },      // events in 30 days
    core: { active: 80, low: 50 },         // profile completion %
    certify: { active: 5, low: 1 },        // active certs
    swap: { active: 3, low: 1 },           // swap events in 30 days
    reports: { active: 5, low: 1 },        // reports in 30 days
    notifications: { active: 10, low: 1 }, // messages in 30 days
};
