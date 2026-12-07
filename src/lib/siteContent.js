/**
 * Words shown on the About and Contact pages and in the footer.
 * Edit this file to change them; no need to dig through the page code.
 * Anything left as '' is simply hidden.
 */
export const SITE = {
    name: "Bobby's Bargains",
    location: 'Plant City, FL',
    tagline: 'One-of-a-kind finds from Plant City, FL',

    // Contact details shown on the Contact page (leave '' to hide)
    email: '',
    phone: '',

    // e.g. 'Pickup in Plant City by appointment, usually evenings and weekends.'
    pickupNote: '',

    // Full links, e.g. 'https://www.facebook.com/yourpage' (leave '' to hide)
    facebook: '',
    instagram: '',
}

export const ABOUT = {
    intro:
        "We're Bobby and his dad, a family team in Plant City, Florida. We find good things that deserve a second home and list them here at fair prices.",

    // Optional longer story: where you find things, how you got started, what you love finding.
    // Each string is its own paragraph. Leave the list empty to hide this section.
    story: [],

    promises: [
        { title: 'One of a kind', text: "Almost everything we sell is a single item. When it's gone, it's gone." },
        { title: 'Real photos', text: 'Every photo is of the actual item, and every listing says what condition it is in.' },
        { title: 'Ask us anything', text: 'Use the question form on any item page and we will reply by email.' },
        { title: 'Ship or pick up', text: 'We ship from Plant City, and many items can be picked up locally.' },
    ],
}
