// Photo credits for the images in public/images. Keep this list in sync when photos change.
// Licences are Creative Commons unless noted. Required attribution is shown on /credits.

export type PhotoCredit = {
  file: string;
  subject: string;
  creator: string;
  license: string;
  source: string;
};

export const PHOTO_CREDITS: PhotoCredit[] = [
  { file: "goat-meat.jpg", subject: "Raw goat meat", creator: "Biswarup Ganguly", license: "CC BY-SA", source: "https://commons.wikimedia.org/wiki/File:Goat_Meat_5983.JPG" },
  { file: "goat-curry.jpg", subject: "Goat curry with naan", creator: "avlxyz", license: "CC BY-SA 2.0", source: "https://www.flickr.com/photos/2110182644" },
  { file: "goat-chops.jpg", subject: "Goat chops", creator: "Wikimedia Commons contributor", license: "CC BY 2.0", source: "https://commons.wikimedia.org/wiki/File:Goat_chops.jpg" },
  { file: "mutton-curry.jpg", subject: "Mutton curry", creator: "avlxyz", license: "CC BY-SA 2.0", source: "https://www.flickr.com/photos/4407913861" },
  { file: "sheep.jpg", subject: "Sheep in a field", creator: "stanzebla", license: "CC BY-SA 2.0", source: "https://www.flickr.com/photos/16160625930" },
  { file: "chicken-curry-cut.jpg", subject: "Raw chicken pieces on display", creator: "Wikimedia Commons contributor", license: "CC BY-SA 4.0", source: "https://commons.wikimedia.org/wiki/File:Fresh_Raw_Chicken_Parts_on_Display.jpg" },
  { file: "chicken-drumsticks.jpg", subject: "Raw chicken drumsticks", creator: "Geoff Peters", license: "CC BY 2.0", source: "https://www.flickr.com/photos/3312851753" },
  { file: "chicken-wings.jpg", subject: "Raw chicken wings", creator: "Wikimedia Commons contributor", license: "CC BY-SA 3.0", source: "https://commons.wikimedia.org/wiki/File:Raw_chicken_wings.jpg" },
  { file: "chicken-breast.jpg", subject: "Seasoned raw chicken", creator: "Southern Foodways Alliance", license: "CC BY 2.0", source: "https://www.flickr.com/photos/2547764021" },
  { file: "whole-chicken.jpg", subject: "Whole raw chicken", creator: "Wikimedia Commons contributor", license: "CC BY 4.0", source: "https://commons.wikimedia.org/wiki/File:Whole_raw_chicken_-_Japan_Dec_22_2019.jpeg" },
  { file: "eggs.jpg", subject: "Fresh eggs in a carton", creator: "Peachyeung316", license: "CC BY-SA 4.0", source: "https://commons.wikimedia.org/wiki/File:Fresh_eggs_carton_and_paper_egg_tray.jpg" },
  { file: "milk.jpg", subject: "Milk bottles", creator: "markhillary", license: "CC BY 2.0", source: "https://www.flickr.com/photos/829573216" },
  { file: "keema.jpg", subject: "Keema matar", creator: "Wikimedia Commons contributor", license: "CC BY-SA 4.0", source: "https://commons.wikimedia.org/wiki/File:Keema_Mattar.jpg" },
];
