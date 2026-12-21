#include "sha256.h"
#include <openssl/evp.h>
#include <fstream>
#include <iomanip>
#include <sstream>
#include <stdexcept>

std::string calculateSHA256(const std::string& filePath) {
    std::ifstream file(filePath, std::ios::binary);

    if (!file.is_open()) {
        throw std::runtime_error("Cannot open file: " + filePath);
    }

    EVP_MD_CTX* context = EVP_MD_CTX_new();

    if (context == nullptr) {
        throw std::runtime_error("Cannot create SHA-256 context");
    }

    if (EVP_DigestInit_ex(context, EVP_sha256(), nullptr) != 1) {
        EVP_MD_CTX_free(context);
        throw std::runtime_error("SHA-256 initialization failed");
    }

    char buffer[8192];

    while (file.read(buffer, sizeof(buffer)) || file.gcount() > 0) {
        if (EVP_DigestUpdate(context, buffer,
                             static_cast<size_t>(file.gcount())) != 1) {
            EVP_MD_CTX_free(context);
            throw std::runtime_error("SHA-256 update failed");
        }
    }

    if (file.bad()) {
        EVP_MD_CTX_free(context);
        throw std::runtime_error("Error while reading file");
    }

    unsigned char hash[EVP_MAX_MD_SIZE];
    unsigned int hashLength = 0;

    if (EVP_DigestFinal_ex(context, hash, &hashLength) != 1) {
        EVP_MD_CTX_free(context);
        throw std::runtime_error("SHA-256 calculation failed");
    }

    EVP_MD_CTX_free(context);

    std::ostringstream result;

    for (unsigned int i = 0; i < hashLength; ++i) {
        result << std::hex
               << std::setw(2)
               << std::setfill('0')
               << static_cast<int>(hash[i]);
    }

    return result.str();
}