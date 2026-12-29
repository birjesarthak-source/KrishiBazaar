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
        seedDemoAccountsAndCrops();
        refreshDemoCropImages();
        seedDemoMarketPrices();
        seedDemoDemandSignals();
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
                "/images/crops/red-onion.jpg"
        );

        CropListing tomato = saveCrop(
                farmer2, veg, "Tomato", "Nattu Desi",
                new BigDecimal("850"), "kg", new BigDecimal("26"),
                LocalDate.now().minusDays(1), "ORGANIC",
                "Vine-ripened Kolar tomatoes grown with zero synthetic sprays.",
                "/images/crops/tomato.jpg"
        );

        saveCrop(
                farmer1, fruit, "Alphonso Mango", "Devgad GI",
                new BigDecimal("420"), "kg", new BigDecimal("240"),
                LocalDate.now().minusDays(1), "ORGANIC",
                "Naturally ripened orchard Alphonso mangoes packed in breathable crates.",
                "/images/crops/alphonso-mango.jpg"
        );

        saveCrop(
                farmer3, grain, "Basmati Rice", "1121 Steam",
                new BigDecimal("25"), "quintal", new BigDecimal("4200"),
                LocalDate.now().minusDays(6), "ORGANIC",
                "Long-grain aromatic Punjab Basmati rice cleaned and moisture-tested.",
                "/images/crops/basmati-rice.jpg"
        );

        saveCrop(
                farmer3, grain, "Wheat", "Lokwan Sharbati",
                new BigDecimal("40"), "quintal", new BigDecimal("2650"),
                LocalDate.now().minusDays(8), "CONVENTIONAL",
                "Plump golden wheat grains suitable for direct retail and flour mills.",
                "/images/crops/wheat.jpg"
        );

        saveCrop(
                farmer2, oil, "Groundnut", "TMV-2 Bold",
                new BigDecimal("600"), "kg", new BigDecimal("88"),
                LocalDate.now().minusDays(4), "CONVENTIONAL",
                "Sun-dried high-oil-content groundnut pods direct from Kolar farm.",
                "/images/crops/groundnut.jpg"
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

    /**
     * Replaces legacy/mismatched Unsplash demo placeholder URLs on already-seeded listings
     * with accurate local crop images without touching custom farmer-uploaded media.
     */
    private void refreshDemoCropImages() {
        List<CropListing> listings = listingRepository.findAll();
        for (CropListing listing : listings) {
            String targetImage = matchDemoCropImage(listing.getCropName());
            if (targetImage == null) continue;
            boolean changed = false;
            for (CropMedia m : listing.getMedia()) {
                if (!"IMAGE".equalsIgnoreCase(m.getMediaType())) continue;
                String current = m.getMediaUrl();
                boolean isLegacyPlaceholder = current == null
                        || current.isBlank()
                        || current.startsWith("https://images.unsplash.com/photo-1618512495648-f9048f6e637d")
                        || current.startsWith("https://images.unsplash.com/photo-1592924357228-91a4daadcfea")
                        || current.startsWith("https://images.unsplash.com/photo-1553279768-865429fa0078")
                        || current.startsWith("https://images.unsplash.com/photo-1586201375761-83865001e31c")
                        || current.startsWith("https://images.unsplash.com/photo-1574323347407-f5e1ad6d020b")
                        || current.startsWith("https://images.unsplash.com/photo-1589927986089-35812388d1f4")
                        || current.startsWith("https://images.unsplash.com/photo-1474979266404-7eaacbcd87c5")
                        || current.startsWith("https://images.unsplash.com/photo-1537640538966-79f369143f8f")
                        || current.startsWith("https://images.unsplash.com/photo-1540420773420-3366772f4999");
                if (isLegacyPlaceholder && !targetImage.equals(current)) {
                    m.setMediaUrl(targetImage);
                    changed = true;
                }
            }
            if (changed) {
                listingRepository.save(listing);
            }
        }
    }

    private String matchDemoCropImage(String cropName) {
        if (cropName == null) return null;
        String lower = cropName.toLowerCase();
        if (lower.contains("red onion") || lower.contains("onion")) return "/images/crops/red-onion.jpg";
        if (lower.contains("tomato")) return "/images/crops/tomato.jpg";
        if (lower.contains("mango")) return "/images/crops/alphonso-mango.jpg";
        if (lower.contains("basmati") || lower.contains("rice")) return "/images/crops/basmati-rice.jpg";
        if (lower.contains("wheat")) return "/images/crops/wheat.jpg";
        if (lower.contains("groundnut") || lower.contains("peanut")) return "/images/crops/groundnut.jpg";
        if (lower.contains("mustard oil")) return "/images/crops/mustard-oil.jpg";
        if (lower.contains("thomson") || lower.contains("green grape")) return "/images/crops/green-grapes.jpg";
        if (lower.contains("soyabean") || lower.contains("soybean")) return "/images/crops/soyabean-seeds.jpg";
        return null;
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
