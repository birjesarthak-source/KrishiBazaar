package com.agribazaar.customer;

import com.agribazaar.common.ResourceNotFoundException;
import com.agribazaar.crop.CropListing;
import com.agribazaar.crop.CropListingRepository;
import com.agribazaar.crop.CropService;
import com.agribazaar.crop.dto.CropDtos;
import com.agribazaar.customer.dto.CustomerDtos;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Map;

/** Service handling Customer profile and saved favourite crops. */
@Service
public class CustomerService {

    private final CustomerRepository customerRepository;
    private final FavouriteRepository favouriteRepository;
    private final CropListingRepository listingRepository;
    private final CropService cropService;

    public CustomerService(
            CustomerRepository customerRepository,
            FavouriteRepository favouriteRepository,
            CropListingRepository listingRepository,
            CropService cropService
    ) {
        this.customerRepository = customerRepository;
        this.favouriteRepository = favouriteRepository;
        this.listingRepository = listingRepository;
        this.cropService = cropService;
    }

    public Customer requireCustomerByUserId(Long userId) {
        return customerRepository.findByUserId(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Customer profile not found."));
    }

    public CustomerDtos.CustomerProfileResponse getProfile(Long userId) {
        Customer c = requireCustomerByUserId(userId);
        return new CustomerDtos.CustomerProfileResponse(
                c.getId(),
                c.getUser().getId(),
                c.getUser().getFullName(),
                c.getUser().getMobileNumber(),
                c.getUser().getEmail(),
                c.getAddress(),
                c.getState(),
                c.getDistrict()
        );
    }

    @Transactional
    public CustomerDtos.CustomerProfileResponse updateProfile(Long userId, CustomerDtos.UpdateCustomerProfileRequest req) {
        Customer c = requireCustomerByUserId(userId);
        c.getUser().setFullName(req.getFullName().trim());
        c.setAddress(req.getAddress().trim());
        c.setState(req.getState().trim());
        c.setDistrict(req.getDistrict().trim());
        customerRepository.save(c);
        return getProfile(userId);
    }

    public List<CropDtos.CropResponse> getFavourites(Long userId) {
        Customer customer = requireCustomerByUserId(userId);
        return favouriteRepository.findByCustomerIdOrderByCreatedAtDesc(customer.getId())
                .stream()
                .map(fav -> cropService.toResponse(fav.getCropListing(), null, null))
                .toList();
    }

    @Transactional
    public Map<String, Object> toggleFavourite(Long userId, Long cropListingId) {
        Customer customer = requireCustomerByUserId(userId);
        var existing = favouriteRepository.findByCustomerIdAndCropListingId(customer.getId(), cropListingId);
        if (existing.isPresent()) {
            favouriteRepository.delete(existing.get());
            return Map.of("favourited", false, "cropId", cropListingId);
        }
        CropListing crop = listingRepository.findById(cropListingId)
                .orElseThrow(() -> new ResourceNotFoundException("Crop listing not found."));
        Favourite fav = new Favourite();
        fav.setCustomer(customer);
        fav.setCropListing(crop);
        favouriteRepository.save(fav);
        return Map.of("favourited", true, "cropId", cropListingId);
    }
}
