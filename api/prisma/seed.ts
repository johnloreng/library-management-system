import { PrismaClient, Role } from "@prisma/client";
import bcrypt from "bcrypt";

const prisma = new PrismaClient();

async function main() {
  const genreNames = ["Fantasy", "Science Fiction", "Mystery", "Biography"];

  const genres = await Promise.all(
    genreNames.map((name) =>
      prisma.genre.upsert({
        where: { name },
        update: { slug: name.toLowerCase().replace(/\s+/g, "-") },
        create: {
          name,
          slug: name.toLowerCase().replace(/\s+/g, "-"),
        },
      }),
    ),
  );

  const sampleBooks = [
    // Fantasy (4 books)
    {
      title: "The Hobbit",
      author: "J.R.R. Tolkien",
      isbn: "9780547928227",
      genre: "Fantasy",
      description: "The classic fantasy adventure of Bilbo Baggins.",
    },
    {
      title: "The Fellowship of the Ring",
      author: "J.R.R. Tolkien",
      isbn: "9780547928210",
      genre: "Fantasy",
      description: "The epic journey to destroy the One Ring begins.",
    },
    {
      title: "A Game of Thrones",
      author: "George R.R. Martin",
      isbn: "9780553103540",
      genre: "Fantasy",
      description: "Noble houses navigate intrigue and war in Westeros.",
    },
    {
      title: "The Name of the Wind",
      author: "Patrick Rothfuss",
      isbn: "9780756404741",
      genre: "Fantasy",
      description: "The tale of Kvothe, legendary wizard and musician.",
    },

    // Science Fiction (4 books)
    {
      title: "Dune",
      author: "Frank Herbert",
      isbn: "9780441172719",
      genre: "Science Fiction",
      description: "A saga of politics, ecology, and prophecy on the desert planet Arrakis.",
    },
    {
      title: "Neuromancer",
      author: "William Gibson",
      isbn: "9780441569595",
      genre: "Science Fiction",
      description: "The seminal cyberpunk classic of cyberspace hackers and AI.",
    },
    {
      title: "Snow Crash",
      author: "Neal Stephenson",
      isbn: "9780553380958",
      genre: "Science Fiction",
      description: "A fast-paced journey through virtual reality and ancient linguistics.",
    },
    {
      title: "Foundation",
      author: "Isaac Asimov",
      isbn: "9780553293357",
      genre: "Science Fiction",
      description: "Psychohistory and the galactic empire's inevitable fall and rebirth.",
    },

    // Mystery (4 books)
    {
      title: "The Big Sleep",
      author: "Raymond Chandler",
      isbn: "9780394758282",
      genre: "Mystery",
      description: "Hardboiled detective Philip Marlowe investigates blackmail and murder.",
    },
    {
      title: "And Then There Were None",
      author: "Agatha Christie",
      isbn: "9780062073488",
      genre: "Mystery",
      description: "Ten strangers are lured to an isolated island and accused of past crimes.",
    },
    {
      title: "The Hound of the Baskervilles",
      author: "Arthur Conan Doyle",
      isbn: "9780140437867",
      genre: "Mystery",
      description: "Sherlock Holmes and Dr. Watson investigate a ghostly hound on the moors.",
    },
    {
      title: "The Maltese Falcon",
      author: "Dashiell Hammett",
      isbn: "9780679722649",
      genre: "Mystery",
      description: "Private investigator Sam Spade is pulled into the hunt for a jewel-encrusted falcon.",
    },

    // Biography (4 books)
    {
      title: "Educated",
      author: "Tara Westover",
      isbn: "9780399590504",
      genre: "Biography",
      description: "A memoir about growing up isolated from society and striving for education.",
    },
    {
      title: "Steve Jobs",
      author: "Walter Isaacson",
      isbn: "9781451648539",
      genre: "Biography",
      description: "The definitive biography of Apple's visionary co-founder.",
    },
    {
      title: "The Diary of a Young Girl",
      author: "Anne Frank",
      isbn: "9780553296983",
      genre: "Biography",
      description: "The writings kept while hiding during the German occupation of the Netherlands.",
    },
    {
      title: "Becoming",
      author: "Michelle Obama",
      isbn: "9781524763138",
      genre: "Biography",
      description: "An intimate and powerful memoir by the former First Lady of the United States.",
    },
  ];

  for (const book of sampleBooks) {
    const genre = genres.find((g) => g.name === book.genre);
    if (!genre) {
      throw new Error(`Missing seeded genre: ${book.genre}`);
    }

    await prisma.book.upsert({
      where: { isbn: book.isbn },
      update: {
        title: book.title,
        author: book.author,
        description: book.description,
        totalCopies: 3,
        availableCopies: 3,
        genreId: genre.id,
      },
      create: {
        title: book.title,
        author: book.author,
        isbn: book.isbn,
        description: book.description,
        totalCopies: 3,
        availableCopies: 3,
        genreId: genre.id,
      },
    });
  }

  // Seed librarian accounts (hashed with bcrypt)
  const librarianHashedPassword = await bcrypt.hash("librarian123", 10);
  const patronHashedPassword = await bcrypt.hash("patron123", 10);

  // 1. librarian@library.com
  await prisma.user.upsert({
    where: { email: "librarian@library.com" },
    update: {
      password: librarianHashedPassword,
      role: Role.LIBRARIAN,
    },
    create: {
      email: "librarian@library.com",
      password: librarianHashedPassword,
      role: Role.LIBRARIAN,
    },
  });

  // 2. librarian@library.org
  await prisma.user.upsert({
    where: { email: "librarian@library.org" },
    update: {
      password: librarianHashedPassword,
      role: Role.LIBRARIAN,
    },
    create: {
      email: "librarian@library.org",
      password: librarianHashedPassword,
      role: Role.LIBRARIAN,
    },
  });

  // 3. patron@library.org
  await prisma.user.upsert({
    where: { email: "patron@library.org" },
    update: {
      password: patronHashedPassword,
      role: Role.PATRON,
    },
    create: {
      email: "patron@library.org",
      password: patronHashedPassword,
      role: Role.PATRON,
    },
  });

  // Seed study spaces
  const sampleSpaces = [
    {
      name: "Quiet Study Room A",
      location: "Floor 2 — North Wing",
      capacity: 2,
      amenities: "Power outlets, desk lamp, sound-insulated walls",
      description: "Focused quiet study room ideal for solo or pair study.",
    },
    {
      name: "Group Collaboration Pod 1",
      location: "Floor 3 — Commons",
      capacity: 6,
      amenities: 'Whiteboard, 55" display monitor, HDMI & USB-C',
      description: "Collaborative study pod with presentation monitor.",
    },
    {
      name: "Group Collaboration Pod 2",
      location: "Floor 3 — Commons",
      capacity: 8,
      amenities: "Dual whiteboards, conference speaker, modular tables",
      description: "Large team collaboration room for group projects.",
    },
    {
      name: "Media & Audio Lab",
      location: "Floor 1 — Digital Studio",
      capacity: 4,
      amenities: "Editing workstation, studio headphones, green screen",
      description: "Multimedia production and audio recording workspace.",
    },
    {
      name: "Research Carrel 12",
      location: "Floor 4 — Archives",
      capacity: 1,
      amenities: "Individual study carrel, locker, archival lamp",
      description: "Private silent desk near archival collections.",
    },
  ];

  for (const space of sampleSpaces) {
    await prisma.space.upsert({
      where: { name: space.name },
      update: {
        location: space.location,
        capacity: space.capacity,
        amenities: space.amenities,
        description: space.description,
      },
      create: space,
    });
  }

  console.log(`Seeded ${genres.length} genres, ${sampleBooks.length} books, and ${sampleSpaces.length} spaces successfully.`);
  console.log(`Seeded librarian accounts: librarian@library.com & librarian@library.org (Password: librarian123)`);
  console.log(`Seeded patron account: patron@library.org (Password: patron123)`);
}

main()
  .catch((e) => {
    console.error("Seeding error:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
