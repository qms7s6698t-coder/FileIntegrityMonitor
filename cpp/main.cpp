#include "sha256.h"
#include <iostream>
#include <string>

int main(int argc, char* argv[]) {
    if (argc != 2) {
        std::cerr << "Usage: fim <file_path>\n";
        return 1;
    }

    try {
        std::string hash = calculateSHA256(argv[1]);

        std::cout << hash << '\n';
    }
    catch (const std::exception& error) {
        std::cerr << "Error: " << error.what() << '\n';
        return 1;
    }

    return 0;
}
