import psycopg2
import bcrypt
import uuid
import json

def seed_auth_users():
    host = "db.nsrzxamkqeunugowbezz.supabase.co"
    port = 5432
    database = "postgres"
    user = "postgres"
    password = r"Aigitech@61"
    
    default_plain_password = "password123"
    print(f"Generating bcrypt hash for '{default_plain_password}'...")
    # Generate bcrypt hash
    salt = bcrypt.gensalt(rounds=10)
    hashed = bcrypt.hashpw(default_plain_password.encode('utf-8'), salt).decode('utf-8')
    if hashed.startswith("$2b$"):
        hashed = "$2a$" + hashed[4:]
    print(f"Hashed password: {hashed}")

    try:
        conn = psycopg2.connect(
            host=host,
            port=port,
            database=database,
            user=user,
            password=password
        )
        conn.autocommit = True
        cursor = conn.cursor()
        
        # 1. First ensure we have the admin user in public.users
        # Check if admin already exists
        cursor.execute("SELECT id FROM public.users WHERE role = 'admin';")
        admin_row = cursor.fetchone()
        
        if not admin_row:
            admin_id = str(uuid.uuid4())
            admin_name = "Admin"
            admin_phone = "+91 99999 99999"
            print(f"Admin user not found. Inserting Admin to public.users (ID: {admin_id})...")
            cursor.execute(
                "INSERT INTO public.users (id, name, phone, role) VALUES (%s, %s, %s, 'admin') RETURNING id;",
                (admin_id, admin_name, admin_phone)
            )
            admin_id = cursor.fetchone()[0]
        else:
            admin_id = admin_row[0]
            print(f"Admin user already exists in public.users (ID: {admin_id})")

        # Clean up old @krishibundle.com auth users to prevent conflicts
        print("Cleaning up old @krishibundle.com users from auth.users...")
        cursor.execute("DELETE FROM auth.users WHERE email LIKE '%@krishibundle.com';")

        # 2. Get all users from public.users
        cursor.execute("SELECT id, name, phone, role FROM public.users;")
        public_users = cursor.fetchall()
        print(f"Found {len(public_users)} users in public.users.")

        # 3. For each public user, insert into auth.users and auth.identities if not already there
        for user_id, name, phone, role in public_users:
            clean_phone = phone.replace(" ", "").replace("+", "")
            email = f"kb{clean_phone}@gmail.com"
            
            # Check if user already exists in auth.users
            cursor.execute("SELECT id FROM auth.users WHERE id = %s;", (user_id,))
            exists_auth = cursor.fetchone()
            
            if not exists_auth:
                print(f"Seeding auth for {name} ({role}) with email {email}...")
                
                # Insert into auth.users
                raw_app_meta = json.dumps({"provider": "email", "providers": ["email"]})
                raw_user_meta = json.dumps({
                    "id": user_id,
                    "name": name,
                    "phone": phone,
                    "role": role,
                    "is_mock": False
                })
                
                cursor.execute("""
                    INSERT INTO auth.users (
                        instance_id,
                        id,
                        aud,
                        role,
                        email,
                        encrypted_password,
                        email_confirmed_at,
                        last_sign_in_at,
                        raw_app_meta_data,
                        raw_user_meta_data,
                        created_at,
                        updated_at,
                        confirmation_token,
                        email_change,
                        email_change_token_new,
                        recovery_token,
                        phone,
                        phone_confirmed_at
                    ) VALUES (
                        '00000000-0000-0000-0000-000000000000',
                        %s,
                        'authenticated',
                        'authenticated',
                        %s,
                        %s,
                        NOW(),
                        NULL,
                        %s,
                        %s,
                        NOW(),
                        NOW(),
                        '',
                        '',
                        '',
                        '',
                        %s,
                        NOW()
                    );
                """, (user_id, email, hashed, raw_app_meta, raw_user_meta, phone))
                
                # Insert into auth.identities (omitting the generated email column)
                identity_id = str(uuid.uuid4())
                identity_data = json.dumps({
                    "sub": user_id,
                    "email": email,
                    "email_verified": True,
                    "phone_verified": True
                })
                
                cursor.execute("""
                    INSERT INTO auth.identities (
                        id,
                        user_id,
                        provider_id,
                        provider,
                        identity_data,
                        created_at,
                        updated_at
                    ) VALUES (
                        %s,
                        %s,
                        %s,
                        'email',
                        %s,
                        NOW(),
                        NOW()
                    );
                """, (identity_id, user_id, email, identity_data))
                
                print(f" Successfully seeded auth for {name}!")
            else:
                print(f"Auth user already exists for {name} ({role}). Updating password...")
                cursor.execute(
                    "UPDATE auth.users SET encrypted_password = %s WHERE id = %s;",
                    (hashed, user_id)
                )

        print("\nAll public users are now synchronized with Supabase Auth!")
        print(f"Credentials password for all accounts is: '{default_plain_password}'")
        
        cursor.close()
        conn.close()
    except Exception as e:
        print("Error seeding auth users:", e)

if __name__ == "__main__":
    seed_auth_users()
