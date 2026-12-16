/*
 * Beeper v3 reference VM — portable C99 host runtime.
 *
 * This is a development VM profile, not a claim that every unspecified
 * behavior matches the original beeper.com compiler.
 */
#include <errno.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

#define TAPE_SIZE 30000u
#define DEFAULT_STEP_LIMIT 100000000ull

typedef struct {
    uint8_t opcode;
    size_t source_offset;
    size_t mate;
} Instruction;

static void fail(const char *message) {
    fprintf(stderr, "beeper-vm: %s\n", message);
    exit(1);
}

static int is_space_byte(unsigned char c) {
    return c == ' ' || c == '\t' || c == '\n' ||
           c == '\r' || c == '\v' || c == '\f';
}

static int decode_token(const unsigned char *p, uint8_t *opcode) {
    static const char alphabet[4][2] = {
        {'b', 'B'}, {'e', 'E'}, {'e', 'E'}, {'p', 'P'}
    };
    unsigned int value = 0;
    unsigned int i;
    for (i = 0; i < 4; ++i) {
        if (p[i] == (unsigned char)alphabet[i][0]) {
            value <<= 1;
        } else if (p[i] == (unsigned char)alphabet[i][1]) {
            value = (value << 1) | 1u;
        } else {
            return 0;
        }
    }
    *opcode = (uint8_t)value;
    return 1;
}

static unsigned char *read_all(const char *path, size_t *length) {
    FILE *f = fopen(path, "rb");
    unsigned char *data;
    long end;
    if (!f) {
        perror(path);
        exit(1);
    }
    if (fseek(f, 0, SEEK_END) != 0 || (end = ftell(f)) < 0 ||
        fseek(f, 0, SEEK_SET) != 0) {
        fclose(f);
        fail("could not determine source file size");
    }
    data = (unsigned char *)malloc((size_t)end + 1u);
    if (!data) {
        fclose(f);
        fail("out of memory reading source");
    }
    *length = fread(data, 1, (size_t)end, f);
    if (ferror(f)) {
        free(data);
        fclose(f);
        fail("could not read source file");
    }
    fclose(f);
    return data;
}

static Instruction *parse_source(const unsigned char *src, size_t length,
                                 size_t *count_out) {
    Instruction *code = NULL;
    size_t count = 0, capacity = 0, i = 0;
    size_t *stack = NULL, depth = 0, stack_capacity = 0;

    while (i < length) {
        uint8_t op;
        if (is_space_byte(src[i])) {
            ++i;
            continue;
        }
        if (i + 4u > length || !decode_token(src + i, &op)) {
            fprintf(stderr, "beeper-vm: invalid token at source byte %lu\n",
                    (unsigned long)i);
            free(code);
            free(stack);
            exit(1);
        }
        if (count == capacity) {
            size_t next = capacity ? capacity * 2u : 128u;
            Instruction *grown =
                (Instruction *)realloc(code, next * sizeof(*code));
            if (!grown) {
                free(code);
                free(stack);
                fail("out of memory parsing instructions");
            }
            code = grown;
            capacity = next;
        }
        code[count].opcode = op;
        code[count].source_offset = i;
        code[count].mate = (size_t)-1;
        if (op == 6u) {
            if (depth == stack_capacity) {
                size_t next = stack_capacity ? stack_capacity * 2u : 64u;
                size_t *grown = (size_t *)realloc(stack, next * sizeof(*stack));
                if (!grown) {
                    free(code);
                    free(stack);
                    fail("out of memory matching loops");
                }
                stack = grown;
                stack_capacity = next;
            }
            stack[depth++] = count;
        } else if (op == 5u) {
            size_t open_index;
            if (depth == 0) {
                fprintf(stderr,
                        "beeper-vm: unmatched loop-end token at source byte %lu\n",
                        (unsigned long)i);
                free(code);
                free(stack);
                exit(1);
            }
            open_index = stack[--depth];
            code[open_index].mate = count;
            code[count].mate = open_index;
        }
        ++count;
        i += 4u;
    }

    if (depth != 0) {
        size_t open_index = stack[depth - 1u];
        fprintf(stderr,
                "beeper-vm: unmatched loop-start token at source byte %lu\n",
                (unsigned long)code[open_index].source_offset);
        free(code);
        free(stack);
        exit(1);
    }
    free(stack);
    *count_out = count;
    return code;
}

static uint64_t parse_step_limit(const char *s) {
    char *end = NULL;
    unsigned long long value;
    errno = 0;
    value = strtoull(s, &end, 10);
    if (errno || !end || *end != '\0' || value == 0)
        fail("invalid step limit (must be a positive integer)");
    return (uint64_t)value;
}

int main(int argc, char **argv) {
    const char *path = NULL;
    uint64_t step_limit = DEFAULT_STEP_LIMIT, steps = 0;
    unsigned char *source;
    size_t source_length, instruction_count, pc = 0, ptr = 0;
    Instruction *code;
    uint8_t tape[TAPE_SIZE] = {0};
    uint8_t clip = 0;

    if (argc == 2) {
        path = argv[1];
    } else if (argc == 4 && strcmp(argv[1], "--steps") == 0) {
        step_limit = parse_step_limit(argv[2]);
        path = argv[3];
    } else {
        fprintf(stderr,
                "Usage: %s [--steps LIMIT] program.beep\n"
                "Default step limit: %llu\n",
                argv[0], (unsigned long long)DEFAULT_STEP_LIMIT);
        return 2;
    }

    source = read_all(path, &source_length);
    code = parse_source(source, source_length, &instruction_count);
    free(source);

    while (pc < instruction_count) {
        uint8_t op = code[pc].opcode;
        if (++steps > step_limit)
            fail("instruction step limit exceeded");

        switch (op) {
        case 15: tape[ptr] = (uint8_t)(tape[ptr] + 1u); ++pc; break;
        case 14: tape[ptr] = (uint8_t)(tape[ptr] - 1u); ++pc; break;
        case 13: tape[ptr] = (uint8_t)(tape[ptr] + 10u); ++pc; break;
        case 12: tape[ptr] = (uint8_t)(tape[ptr] - 10u); ++pc; break;
        case 11:
            if (ptr + 1u >= TAPE_SIZE) fail("data pointer moved past right tape boundary");
            ++ptr; ++pc; break;
        case 10:
            if (ptr == 0) fail("data pointer moved past left tape boundary");
            --ptr; ++pc; break;
        case 9:
            if (putchar((int)tape[ptr]) == EOF) fail("stdout write failed");
            ++pc; break;
        case 8:
            if (printf("%u", (unsigned int)tape[ptr]) < 0)
                fail("stdout write failed");
            ++pc; break;
        case 7: {
            int ch = getchar();
            tape[ptr] = (uint8_t)(ch == EOF ? 0 : (unsigned char)ch);
            ++pc;
            break;
        }
        case 6:
            if (tape[ptr] == 0) pc = code[pc].mate + 1u;
            else ++pc;
            break;
        case 5:
            if (tape[ptr] != 0) pc = code[pc].mate;
            else ++pc;
            break;
        case 4: tape[ptr] = 0; ++pc; break;
        case 3: clip = tape[ptr]; ++pc; break;
        case 2: tape[ptr] = clip; ++pc; break;
        case 1:
            if (tape[ptr] == 0) pc += 2u;
            else ++pc;
            break;
        case 0: ++pc; break;
        default: fail("internal invalid opcode");
        }
    }

    free(code);
    if (fflush(stdout) != 0) fail("stdout flush failed");
    return 0;
}
