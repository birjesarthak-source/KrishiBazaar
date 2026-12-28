package com.agribazaar.config;

import com.agribazaar.analytics.CropDemand;
import com.agribazaar.analytics.CropDemandRepository;
import com.agribazaar.analytics.MarketPrice;
import com.agribazaar.analytics.MarketPriceRepository;
import com.agribazaar.auth.User;
import com.agribazaar.auth.UserRepository;
import com.agribazaar.auth.UserRole;
import com.agribazaar.crop.*;
import com.agribazaar.customer.Customer;
import com.agribazaar.customer.CustomerRepository;
import com.agribazaar.farmer.Farmer;
import com.agribazaar.farmer.FarmerRepository;
import com.agribazaar.order.Enquiry;
import com.agribazaar.order.EnquiryRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

/**
 * Populates starter categories, sample users/crops, and clearly labelled demonstration
 * analytics records when the MySQL database is empty.
 */
@Component
public class DataSeeder implements CommandLineRunner {

    private final CropCategoryRepository categoryRepository;
    private final UserRepository userRepository;
    private final FarmerRepository farmerRepository;
    private final CustomerRepository customerRepository;
    private final CropListingRepository listingRepository;
    private final MarketPriceRepository marketPriceRepository;
    private final CropDemandRepository demandRepository;
    private final EnquiryRepository enquiryRepository;
    private final PasswordEncoder passwordEncoder;

    public DataSeeder(
            CropCategoryRepository categoryRepository,
            UserRepository userRepository,
            FarmerRepository farmerRepository,
            CustomerRepository customerRepository,
            CropListingRepository listingRepository,
            MarketPriceRepository marketPriceRepository,
            CropDemandRepository demandRepository,
            EnquiryRepository enquiryRepository,
            PasswordEncoder passwordEncoder
    ) {
        this.categoryRepository = categoryRepository;
        this.userRepository = userRepository;
        this.farmerRepository = farmerRepository;
        this.customerRepository = customerRepository;
        this.listingRepository = listingRepository;
        this.marketPriceRepository = marketPriceRepository;
        this.demandRepository = demandRepository;
        this.enquiryRepository = enquiryRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    public void run(String... args) {
        seedCategories();
        seedAdminAccount();
        seedDemoAccountsAndCrops();
        seedKarnatakaShowcaseListings();
        seedDemoMarketPrices();
        seedDemoDemandSignals();
    }

    private void seedAdminAccount() {
        User admin = userRepository.findByMobileNumber("9000000000")
                .or(() -> userRepository.findByEmailIgnoreCase("admin@krishibazaar.in"))
                .orElseGet(User::new);
        admin.setFullName("KrishiBazaar Admin");
        admin.setMobileNumber("9000000000");
        admin.setEmail("admin@krishibazaar.in");
        admin.setPasswordHash(passwordEncoder.encode("admin123"));
        admin.setRole(UserRole.ADMIN);
        admin.setActive(true);
        userRepository.save(admin);
    }

    private void seedCategories() {
        if (categoryRepository.count() > 0) return;
        List<String[]> cats = List.of(
                new String[]{"Vegetables", "Fresh farm-picked vegetables"},
                new String[]{"Fruits", "Orchard fruits and seasonal produce"},
                new String[]{"Grains", "Wheat, rice, millets, and cereals"},
                new String[]{"Pulses", "Lentils, chickpeas, and beans"},
                new String[]{"Spices", "Turmeric, chillies, and whole spices"},
                new String[]{"Oilseeds", "Mustard, groundnut, and soyabean"}
        );
        for (String[] pair : cats) {
            CropCategory c = new CropCategory();
            c.setName(pair[0]);
            c.setDescription(pair[1]);
            categoryRepository.save(c);
        }
    }

    private void seedDemoAccountsAndCrops() {
        if (listingRepository.count() > 0) return;

        Farmer farmer1 = createFarmerIfMissing(
                "Rameshwar Patel", "9876543210", "rameshwar@krishibazaar.demo",
                "Maharashtra", "Nashik", "Lasalgaon", "Plot 14, Lasalgaon Road, Nashik",
                20.1456, 74.2319, true, "CHECKS_PASSED_PENDING_REVIEW"
        );
        Farmer farmer2 = createFarmerIfMissing(
                "Basavaraj Gowda", "9845012345", "basavaraj@krishibazaar.demo",
                "Karnataka", "Kolar", "Malur", "Survey 42, Malur Taluk, Kolar",
                13.0040, 77.9380, true, "CHECKS_PASSED_PENDING_REVIEW"
        );
        Farmer farmer3 = createFarmerIfMissing(
                "Gurpreet Singh", "9823456789", "gurpreet@krishibazaar.demo",
                "Punjab", "Ludhiana", "Jagraon", "Khasra 88, Jagraon, Ludhiana",
                30.7885, 75.4744, false, "PENDING_VERIFICATION"
        );

        Customer demoCustomer = createCustomerIfMissing(
                "Ananya Sharma", "9123456780", "ananya@krishibazaar.demo",
                "22 MG Road, Indiranagar", "Karnataka", "Bengaluru Urban"
        );

        CropCategory veg = categoryRepository.findByNameIgnoreCase("Vegetables").orElseThrow();
        CropCategory fruit = categoryRepository.findByNameIgnoreCase("Fruits").orElseThrow();
        CropCategory grain = categoryRepository.findByNameIgnoreCase("Grains").orElseThrow();
        CropCategory oil = categoryRepository.findByNameIgnoreCase("Oilseeds").orElseThrow();

        CropListing onion = saveCrop(
                farmer1, veg, "Red Onion", "Nashik N-53",
                new BigDecimal("1400"), "kg", new BigDecimal("32"),
                LocalDate.now().minusDays(2), "CONVENTIONAL",
                "Firm, cured red onions graded directly at Lasalgaon farm gate.",
                "https://images.unsplash.com/photo-1618512495648-f9048f6e637d?auto=format&fit=crop&w=900&q=80"
        );

        CropListing tomato = saveCrop(
                farmer2, veg, "Tomato", "Nattu Desi",
                new BigDecimal("850"), "kg", new BigDecimal("26"),
                LocalDate.now().minusDays(1), "ORGANIC",
                "Vine-ripened Kolar tomatoes grown with zero synthetic sprays.",
                "https://images.unsplash.com/photo-1592924357228-91a4daadcfea?auto=format&fit=crop&w=900&q=80"
        );

        saveCrop(
                farmer1, fruit, "Alphonso Mango", "Devgad GI",
                new BigDecimal("420"), "kg", new BigDecimal("240"),
                LocalDate.now().minusDays(1), "ORGANIC",
                "Naturally ripened orchard Alphonso mangoes packed in breathable crates.",
                "https://images.unsplash.com/photo-1553279768-865429fa0078?auto=format&fit=crop&w=900&q=80"
        );

        saveCrop(
                farmer3, grain, "Basmati Rice", "1121 Steam",
                new BigDecimal("25"), "quintal", new BigDecimal("4200"),
                LocalDate.now().minusDays(6), "ORGANIC",
                "Long-grain aromatic Punjab Basmati rice cleaned and moisture-tested.",
                "https://images.unsplash.com/photo-1586201375761-83865001e31c?auto=format&fit=crop&w=900&q=80"
        );

        saveCrop(
                farmer3, grain, "Wheat", "Lokwan Sharbati",
                new BigDecimal("40"), "quintal", new BigDecimal("2650"),
                LocalDate.now().minusDays(8), "CONVENTIONAL",
                "Plump golden wheat grains suitable for direct retail and flour mills.",
                "https://images.unsplash.com/photo-1574323347407-f5e1ad6d020b?auto=format&fit=crop&w=900&q=80"
        );

        saveCrop(
                farmer2, oil, "Groundnut", "TMV-2 Bold",
                new BigDecimal("600"), "kg", new BigDecimal("88"),
                LocalDate.now().minusDays(4), "CONVENTIONAL",
                "Sun-dried high-oil-content groundnut pods direct from Kolar farm.",
                "https://images.unsplash.com/photo-1589927986089-35812388d1f4?auto=format&fit=crop&w=900&q=80"
        );

        // Seed 2 starter enquiries for demo analytics & farmer/customer dashboards
        Enquiry e1 = new Enquiry();
        e1.setCustomer(demoCustomer);
        e1.setFarmer(farmer2);
        e1.setCropListing(tomato);
        e1.setRequestedQuantity(new BigDecimal("50"));
        e1.setOfferedPricePerUnit(new BigDecimal("25"));
        e1.setMessage("Interested in 50 kg weekly pickup from Kolar farm gate.");
        e1.setStatus("PENDING");
        enquiryRepository.save(e1);

        Enquiry e2 = new Enquiry();
        e2.setCustomer(demoCustomer);
        e2.setFarmer(farmer1);
        e2.setCropListing(onion);
        e2.setRequestedQuantity(new BigDecimal("100"));
        e2.setOfferedPricePerUnit(new BigDecimal("31"));
        e2.setMessage("Can we pick up 100 kg on Saturday morning?");
        e2.setStatus("ACCEPTED");
        e2.setFarmerReply("Yes, morning 7 AM to 11 AM pickup available.");
        enquiryRepository.save(e2);
    }

    private void seedKarnatakaShowcaseListings() {
        // Idempotent: skip if all showcase farmer listings already exist
        if (listingRepository.count() >= 23) return;

        CropCategory veg = categoryRepository.findByNameIgnoreCase("Vegetables").orElseThrow();
        CropCategory fruit = categoryRepository.findByNameIgnoreCase("Fruits").orElseThrow();
        CropCategory grain = categoryRepository.findByNameIgnoreCase("Grains").orElseThrow();
        CropCategory pulse = categoryRepository.findByNameIgnoreCase("Pulses").orElseThrow();
        CropCategory spice = categoryRepository.findByNameIgnoreCase("Spices").orElseThrow();
        CropCategory oil = categoryRepository.findByNameIgnoreCase("Oilseeds").orElseThrow();

        // Demo buyers only (no fake orders/enquiries that pollute real analytics)
        createCustomerIfMissing(
                "Kavitha Nair", "9100001001", "kavitha.buyer@krishibazaar.demo",
                "14 Jayanagar 4th Block", "Karnataka", "Bengaluru Urban"
        );
        createCustomerIfMissing(
                "Suresh Kulkarni", "9100001002", "suresh.buyer@krishibazaar.demo",
                "48 Vidyanagar Main Road", "Karnataka", "Dharwad"
        );

        Farmer kolar = createFarmerIfMissing(
                "Basavaraj Gowda", "9845012345", "basavaraj@krishibazaar.demo",
                "Karnataka", "Kolar", "Malur", "Survey 42, Malur Taluk, Kolar",
                13.0040, 77.9380, true, "CHECKS_PASSED_PENDING_REVIEW"
        );
        Farmer chikkaballapur = createFarmerIfMissing(
                "Manjunath Reddy", "9845020001", "manjunath@krishibazaar.demo",
                "Karnataka", "Chikkaballapur", "Sidlaghatta", "Plot 11, Sidlaghatta Road, Chikkaballapur",
                13.3894, 77.8689, true, "CHECKS_PASSED_PENDING_REVIEW"
        );
        Farmer hassan = createFarmerIfMissing(
                "Lakshmi Devi", "9845020002", "lakshmi@krishibazaar.demo",
                "Karnataka", "Hassan", "Belur", "Green Valley Estate, Belur, Hassan",
                13.1653, 75.8655, true, "CHECKS_PASSED_PENDING_REVIEW"
        );
        Farmer mandya = createFarmerIfMissing(
                "Srinivas Murthy", "9845020003", "srinivas@krishibazaar.demo",
                "Karnataka", "Mandya", "Maddur", "Cauvery Canal Plot 9, Maddur, Mandya",
                12.5844, 77.0439, true, "CHECKS_PASSED_PENDING_REVIEW"
        );
        Farmer mysuru = createFarmerIfMissing(
                "Ningappa Shetty", "9845020004", "ningappa@krishibazaar.demo",
                "Karnataka", "Mysuru", "Nanjangud", "Riverbank Farm, Nanjangud, Mysuru",
                12.1190, 76.6801, true, "CHECKS_PASSED_PENDING_REVIEW"
        );
        Farmer haveri = createFarmerIfMissing(
                "Shivanand Patil", "9845020005", "shivanand@krishibazaar.demo",
                "Karnataka", "Haveri", "Byadgi", "APMC Link Farm, Byadgi, Haveri",
                14.6776, 75.4892, true, "CHECKS_PASSED_PENDING_REVIEW"
        );
        Farmer kalaburagi = createFarmerIfMissing(
                "Mallikarjun Biradar", "9845020006", "mallikarjun@krishibazaar.demo",
                "Karnataka", "Kalaburagi", "Sedam", "Black Soil Block 7, Sedam, Kalaburagi",
                17.1794, 77.2870, true, "CHECKS_PASSED_PENDING_REVIEW"
        );
        Farmer tumakuru = createFarmerIfMissing(
                "Nagarajappa K", "9845020007", "nagaraj@krishibazaar.demo",
                "Karnataka", "Tumakuru", "Tiptur", "Coconut Grove 19, Tiptur, Tumakuru",
                13.2572, 76.4775, true, "CHECKS_PASSED_PENDING_REVIEW"
        );
        Farmer dharwad = createFarmerIfMissing(
                "Prakash Deshpande", "9845020008", "prakash@krishibazaar.demo",
                "Karnataka", "Dharwad", "Hubballi", "Navalgund Road Plot 5, Dharwad",
                15.4589, 75.0078, true, "CHECKS_PASSED_PENDING_REVIEW"
        );

        saveShowcaseCropIfMissing(chikkaballapur, veg, "Potato", "Jyoti Table",
                new BigDecimal("1200"), "kg", new BigDecimal("24"), LocalDate.now().minusDays(2), "CONVENTIONAL",
                "Clean, uniform Sidlaghatta potatoes sorted for retail and household storage.",
                "https://images.unsplash.com/photo-1518977676601-b53f82aba655?auto=format&fit=crop&w=900&q=80",
                "Grade A", "Jute Sack", new BigDecimal("20"), 45, new BigDecimal("78.0"));

        saveShowcaseCropIfMissing(kolar, veg, "Carrot", "Ooty Red",
                new BigDecimal("650"), "kg", new BigDecimal("36"), LocalDate.now().minusDays(1), "ORGANIC",
                "Crisp sweet Kolar red carrots washed in cold water and packed fresh.",
                "https://images.unsplash.com/photo-1598170845058-32b9d6a5da37?auto=format&fit=crop&w=900&q=80",
                "Export", "Crate", new BigDecimal("10"), 12, null);

        saveShowcaseCropIfMissing(hassan, veg, "French Beans", "Selection-9",
                new BigDecimal("480"), "kg", new BigDecimal("48"), LocalDate.now().minusDays(1), "CONVENTIONAL",
                "Tender stringless green beans picked at dawn from Hassan highland plots.",
                "https://images.unsplash.com/photo-1567375698348-5d9d5ae99de0?auto=format&fit=crop&w=900&q=80",
                "Grade A", "Crate", new BigDecimal("5"), 6, null);

        saveShowcaseCropIfMissing(dharwad, veg, "Red Onion", "Telagi Local",
                new BigDecimal("2200"), "kg", new BigDecimal("28"), LocalDate.now().minusDays(3), "CONVENTIONAL",
                "Low-moisture Dharwad onions cured naturally for longer pantry shelf life.",
                "https://images.unsplash.com/photo-1618512495648-f9048f6e637d?auto=format&fit=crop&w=900&q=80",
                "Grade A", "Mesh Bag", new BigDecimal("25"), 60, new BigDecimal("13.5"));

        saveShowcaseCropIfMissing(mysuru, veg, "Green Chilli", "Guntur Sannam",
                new BigDecimal("320"), "kg", new BigDecimal("54"), LocalDate.now().minusDays(1), "CONVENTIONAL",
                "Sharp, glossy green chillies sorted to remove blemishes.",
                "https://images.unsplash.com/photo-1588252303782-cb80119abd6d?auto=format&fit=crop&w=900&q=80",
                "Grade A", "Crate", new BigDecimal("5"), 8, null);

        saveShowcaseCropIfMissing(kolar, fruit, "Alphonso Mango", "Srinivaspur GI",
                new BigDecimal("550"), "kg", new BigDecimal("195"), LocalDate.now().minusDays(1), "ORGANIC",
                "Carbide-free tree-ripened mangoes from Karnataka's famed Srinivaspur belt.",
                "https://images.unsplash.com/photo-1553279768-865429fa0078?auto=format&fit=crop&w=900&q=80",
                "Export", "Box", new BigDecimal("5"), 9, null);

        saveShowcaseCropIfMissing(mysuru, fruit, "Nanjangud Banana", "Rasabale GI",
                new BigDecimal("900"), "kg", new BigDecimal("44"), LocalDate.now().minusDays(1), "ORGANIC",
                "Aromatic GI-tagged Nanjangud Rasabale bananas harvested at optimal starch maturity.",
                "https://images.unsplash.com/photo-1571771894821-ce9b6c11b08e?auto=format&fit=crop&w=900&q=80",
                "Export", "Crate", new BigDecimal("10"), 7, null);

        saveShowcaseCropIfMissing(tumakuru, fruit, "Tender Coconut", "Tiptur Tall",
                new BigDecimal("1500"), "piece", new BigDecimal("34"), LocalDate.now(), "ORGANIC",
                "Sweet high-volume water coconuts directly from Tiptur orchard groves.",
                "https://images.unsplash.com/photo-1589606663923-283bbd309229?auto=format&fit=crop&w=900&q=80",
                "Grade A", "Bulk Loose", new BigDecimal("25"), 18, null);

        saveShowcaseCropIfMissing(chikkaballapur, fruit, "Blue Grapes", "Bangalore Blue",
                new BigDecimal("360"), "kg", new BigDecimal("72"), LocalDate.now().minusDays(1), "CONVENTIONAL",
                "Rich purple seeded grapes from Chikkaballapur vineyards, hand-clipped in clusters.",
                "https://images.unsplash.com/photo-1537640538966-79f369143f8f?auto=format&fit=crop&w=900&q=80",
                "Grade A", "Box", new BigDecimal("5"), 6, null);

        saveShowcaseCropIfMissing(mandya, grain, "Ragi (Finger Millet)", "GPU-28",
                new BigDecimal("1800"), "kg", new BigDecimal("42"), LocalDate.now().minusDays(5), "ORGANIC",
                "Stone-cleaned calcium-rich finger millet dried naturally under Mandya sun.",
                "https://images.unsplash.com/photo-1586201375761-83865001e31c?auto=format&fit=crop&w=900&q=80",
                "Grade A", "Jute Sack", new BigDecimal("10"), 180, new BigDecimal("11.2"));

        saveShowcaseCropIfMissing(mandya, grain, "Sona Masoori Paddy", "BPT-5204",
                new BigDecimal("35"), "quintal", new BigDecimal("2450"), LocalDate.now().minusDays(6), "CONVENTIONAL",
                "Low-starch Cauvery-basin paddy ready for custom milling.",
                "https://images.unsplash.com/photo-1574323347407-f5e1ad6d020b?auto=format&fit=crop&w=900&q=80",
                "Grade A", "Jute Sack", new BigDecimal("1"), 240, new BigDecimal("12.8"));

        saveShowcaseCropIfMissing(haveri, grain, "Maize", "Hybrid Yellow",
                new BigDecimal("28"), "quintal", new BigDecimal("2180"), LocalDate.now().minusDays(4), "CONVENTIONAL",
                "Bright moisture-checked dry maize kernels suitable for food and poultry feed.",
                "https://images.unsplash.com/photo-1551754655-cd27e38d2076?auto=format&fit=crop&w=900&q=80",
                "Grade B", "Jute Sack", new BigDecimal("1"), 180, new BigDecimal("13.0"));

        saveShowcaseCropIfMissing(kalaburagi, pulse, "Toor Dal (Red Gram)", "TS-3R GI",
                new BigDecimal("1100"), "kg", new BigDecimal("128"), LocalDate.now().minusDays(3), "ORGANIC",
                "Unpolished Kalaburagi GI red gram with high protein and rich earthy aroma.",
                "https://images.unsplash.com/photo-1585996746273-77a91f48e1a9?auto=format&fit=crop&w=900&q=80",
                "Export", "Jute Sack", new BigDecimal("10"), 240, new BigDecimal("10.5"));

        saveShowcaseCropIfMissing(kalaburagi, pulse, "Bengal Gram", "JG-11 Desi",
                new BigDecimal("950"), "kg", new BigDecimal("74"), LocalDate.now().minusDays(4), "CONVENTIONAL",
                "Uniform bold chana grown in black cotton soils of Sedam.",
                "https://images.unsplash.com/photo-1515543904379-3d757abe72e0?auto=format&fit=crop&w=900&q=80",
                "Grade A", "Jute Sack", new BigDecimal("10"), 210, new BigDecimal("11.0"));

        saveShowcaseCropIfMissing(haveri, spice, "Byadgi Red Chilli", "Kaddi Stemless GI",
                new BigDecimal("420"), "kg", new BigDecimal("310"), LocalDate.now().minusDays(3), "ORGANIC",
                "Deep crimson low-pungency GI Byadgi chillies prized for natural color and flavor.",
                "https://images.unsplash.com/photo-1583119022894-919a68a3d0e3?auto=format&fit=crop&w=900&q=80",
                "Export", "Box", new BigDecimal("2"), 150, new BigDecimal("9.2"));

        saveShowcaseCropIfMissing(hassan, spice, "Fresh Ginger", "Himachal Local",
                new BigDecimal("540"), "kg", new BigDecimal("96"), LocalDate.now().minusDays(2), "ORGANIC",
                "Plump, aromatic washed ginger rhizomes harvested from Malnad transition belt.",
                "https://images.unsplash.com/photo-1615485290382-441e4d049cb5?auto=format&fit=crop&w=900&q=80",
                "Grade A", "Crate", new BigDecimal("5"), 28, new BigDecimal("80.0"));

        saveShowcaseCropIfMissing(dharwad, oil, "Sunflower Seeds", "KBSH-44",
                new BigDecimal("780"), "kg", new BigDecimal("64"), LocalDate.now().minusDays(5), "CONVENTIONAL",
                "Clean, high-oil black-striped sunflower seeds sorted for cold-press mills.",
                "https://images.unsplash.com/photo-1470509037663-253afd7f0f51?auto=format&fit=crop&w=900&q=80",
                "Grade A", "Jute Sack", new BigDecimal("10"), 150, new BigDecimal("8.5"));
    }

    private void saveShowcaseCropIfMissing(
            Farmer farmer, CropCategory cat, String name, String variety,
            BigDecimal qty, String unit, BigDecimal price, LocalDate harvestDate,
            String cultivationType, String desc, String imageUrl,
            String qualityGrade, String packagingType, BigDecimal minOrderQty,
            Integer shelfLifeDays, BigDecimal moisturePercent
    ) {
        boolean exists = listingRepository.findByStatusOrderByCreatedAtDesc("AVAILABLE").stream()
                .anyMatch(c -> c.getCropName().equalsIgnoreCase(name)
                        && c.getVariety() != null && c.getVariety().equalsIgnoreCase(variety)
                        && c.getFarmer().getId().equals(farmer.getId()));
        if (exists) return;

        CropListing c = saveCrop(farmer, cat, name, variety, qty, unit, price, harvestDate, cultivationType, desc, imageUrl);
        c.setQualityGrade(qualityGrade);
        c.setPackagingType(packagingType);
        c.setMinOrderQty(minOrderQty);
        c.setShelfLifeDays(shelfLifeDays);
        c.setMoisturePercent(moisturePercent);
        c.setDemoListing(true);
        listingRepository.save(c);
    }

    private Farmer createFarmerIfMissing(
            String name, String mobile, String email,
            String state, String district, String village, String address,
            double lat, double lng, boolean showExact, String verificationStatus
    ) {
        return userRepository.findByMobileNumber(mobile)
                .flatMap(u -> farmerRepository.findByUserId(u.getId()))
                .orElseGet(() -> {
                    User u = new User();
                    u.setFullName(name);
                    u.setMobileNumber(mobile);
                    u.setEmail(email);
                    u.setPasswordHash(passwordEncoder.encode("farmer123"));
                    u.setRole(UserRole.FARMER);
                    u = userRepository.save(u);

                    Farmer f = new Farmer();
                    f.setUser(u);
                    f.setState(state);
                    f.setDistrict(district);
                    f.setVillage(village);
                    f.setFarmAddress(address);
                    f.setLatitude(lat);
                    f.setLongitude(lng);
                    f.setShowExactLocation(showExact);
                    f.setVerificationStatus(verificationStatus);
                    f.setVerificationNotes("Demo account seeded for KrishiBazaar preview.");
                    return farmerRepository.save(f);
                });
    }

    private Customer createCustomerIfMissing(
            String name, String mobile, String email,
            String address, String state, String district
    ) {
        return userRepository.findByMobileNumber(mobile)
                .flatMap(u -> customerRepository.findByUserId(u.getId()))
                .orElseGet(() -> {
                    User u = new User();
                    u.setFullName(name);
                    u.setMobileNumber(mobile);
                    u.setEmail(email);
                    u.setPasswordHash(passwordEncoder.encode("customer123"));
                    u.setRole(UserRole.CUSTOMER);
                    u = userRepository.save(u);

                    Customer c = new Customer();
                    c.setUser(u);
                    c.setAddress(address);
                    c.setState(state);
                    c.setDistrict(district);
                    return customerRepository.save(c);
                });
    }

    private CropListing saveCrop(
            Farmer farmer, CropCategory cat, String name, String variety,
            BigDecimal qty, String unit, BigDecimal price, LocalDate harvestDate,
            String cultivationType, String desc, String imageUrl
    ) {
        CropListing c = new CropListing();
        c.setFarmer(farmer);
        c.setCategory(cat);
        c.setCropName(name);
        c.setVariety(variety);
        c.setQuantityAvailable(qty);
        c.setUnit(unit);
        c.setPricePerUnit(price);
        c.setHarvestDate(harvestDate);
        c.setExpectedAvailabilityDate(LocalDate.now());
        c.setCultivationType(cultivationType);
        c.setDescription(desc);
        c.setPickupAddress(farmer.getFarmAddress());
        c.setContactPhone(farmer.getUser().getMobileNumber());
        c.setLatitude(farmer.getLatitude());
        c.setLongitude(farmer.getLongitude());
        c.setStatus("AVAILABLE");

        CropMedia m = new CropMedia();
        m.setCropListing(c);
        m.setMediaType("IMAGE");
        m.setMediaUrl(imageUrl);
        m.setPrimary(true);
        c.getMedia().add(m);

        return listingRepository.save(c);
    }

    private void seedDemoMarketPrices() {
        if (marketPriceRepository.count() > 0) return;

        LocalDate today = LocalDate.now();
        String source = "Demo APMC Dataset (Indicative Reference Only)";
        addPriceSeries("Tomato", "Kolar Mandi", "Karnataka", 1600, 1950, 1800, today.minusMonths(3), source);
        addPriceSeries("Tomato", "Kolar Mandi", "Karnataka", 1750, 2150, 1950, today.minusMonths(2), source);
        addPriceSeries("Tomato", "Nashik APMC", "Maharashtra", 1900, 2400, 2150, today.minusMonths(1), source);
        addPriceSeries("Tomato", "Kolar Mandi", "Karnataka", 2050, 2600, 2320, today, source);

        addPriceSeries("Red Onion", "Lasalgaon APMC", "Maharashtra", 1850, 2250, 2050, today.minusMonths(3), source);
        addPriceSeries("Red Onion", "Lasalgaon APMC", "Maharashtra", 2000, 2450, 2220, today.minusMonths(2), source);
        addPriceSeries("Red Onion", "Hubballi Mandi", "Karnataka", 2150, 2650, 2400, today.minusMonths(1), source);
        addPriceSeries("Red Onion", "Lasalgaon APMC", "Maharashtra", 2300, 2900, 2620, today, source);

        addPriceSeries("Basmati Rice", "Karnal APMC", "Haryana", 3600, 4100, 3850, today.minusMonths(3), source);
        addPriceSeries("Basmati Rice", "Amritsar Mandi", "Punjab", 3700, 4200, 3950, today.minusMonths(1), source);
        addPriceSeries("Basmati Rice", "Jagraon Mandi", "Punjab", 3850, 4400, 4120, today, source);

        addPriceSeries("Wheat", "Indore APMC", "Madhya Pradesh", 2300, 2550, 2420, today.minusMonths(2), source);
        addPriceSeries("Wheat", "Ludhiana Mandi", "Punjab", 2400, 2700, 2550, today, source);
    }

    private void addPriceSeries(String crop, String market, String state, double min, double max, double avg, LocalDate date, String source) {
        MarketPrice mp = new MarketPrice();
        mp.setCropName(crop);
        mp.setMarketName(market);
        mp.setState(state);
        mp.setMinPrice(BigDecimal.valueOf(min));
        mp.setMaxPrice(BigDecimal.valueOf(max));
        mp.setAvgPrice(BigDecimal.valueOf(avg));
        mp.setUnit("quintal");
        mp.setPriceDate(date);
        mp.setDataSource(source);
        mp.setDemoData(true);
        marketPriceRepository.save(mp);
    }

    private void seedDemoDemandSignals() {
        if (demandRepository.count() > 0) return;

        // Actual initial platform activity aligned strictly with the 2 seeded enquiries (0 searches/orders yet)
        saveDemand("Tomato", "Karnataka", 0, 1, BigDecimal.ZERO, 84, "Current Cycle", false);
        saveDemand("Red Onion", "Maharashtra", 0, 1, BigDecimal.ZERO, 88, "Current Cycle", false);

        // Clearly separated estimated seasonal baselines
        saveDemand("Tomato", "All India", 0, 0, BigDecimal.ZERO, 86, "Seasonal Baseline", true);
        saveDemand("Red Onion", "All India", 0, 0, BigDecimal.ZERO, 91, "Seasonal Baseline", true);
        saveDemand("Basmati Rice", "All India", 0, 0, BigDecimal.ZERO, 79, "Seasonal Baseline", true);
        saveDemand("Wheat", "All India", 0, 0, BigDecimal.ZERO, 74, "Seasonal Baseline", true);
    }

    private void saveDemand(
            String crop, String state, long searches, long enquiries, BigDecimal orderQty,
            int score, String period, boolean isEstimated
    ) {
        CropDemand d = new CropDemand();
        d.setCropName(crop);
        d.setState(state);
        d.setSearchCount(searches);
        d.setEnquiryCount(enquiries);
        d.setOrderQuantityTotal(orderQty);
        d.setEstimatedSeasonalDemandScore(score);
        d.setPeriodLabel(period);
        d.setEstimatedBaseline(isEstimated);
        demandRepository.save(d);
    }
}
