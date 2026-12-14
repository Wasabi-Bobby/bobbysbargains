/**
 * Words shown on the About and Contact pages and in the footer.
 * Edit this file to change them; no need to dig through the page code.
 * Anything left as '' is simply hidden.
 */
import { LOCATIONS, SHIPPING_AREA } from './config'

const AREAS = LOCATIONS.map((l) => l.label).join(' or ')

export const SITE = {
    name: "Bobby's Bargains",
    areas: AREAS,
    tagline: 'Novel finds, especially records, at fair prices',

    // Contact details shown on the Contact page (leave '' to hide)
    email: '',
    phone: '',

    // e.g. 'Pickup by appointment, usually evenings and weekends.'
    pickupNote: '',

    // Full links, e.g. 'https://www.facebook.com/yourpage' (leave '' to hide)
    facebook: '',
    instagram: '',
}

export const ABOUT = {
    // Each string is its own paragraph; the first one is shown larger
    intro: [
        'We are a family owned business that likes to try to find novel items, especially records, and offer a fair price.',
        'If you live near Dallas-Fort Worth Texas area or Hillsborough County in FL, you can also message us to just directly pick up items to save some money on shipping (and time). We will try to respond as soon as possible to any inquiries!',
        "Reminder that not all items are exclusively in FL or TX, but they should all be marked (if they aren't then yell at me (Bobby) in the email!)",
    ],

    // Optional longer story: where you find things, how you got started, what you love finding.
    // Each string is its own paragraph. Leave the list empty to hide this section.
    story: [],

    promises: [
        { title: 'One of a kind', text: "Almost everything we sell is a single item. When it's gone, it's gone." },
        { title: 'Ask us anything', text: 'Use the question form on any item page and we will reply by email.' },
        { title: 'Ship or pick up', text: `We ship within ${SHIPPING_AREA}. Near ${AREAS}? Message us about local pickup.` },
        { title: 'Marked by location', text: 'Every listing says whether the item is in Florida or Texas.' },
    ],
}
