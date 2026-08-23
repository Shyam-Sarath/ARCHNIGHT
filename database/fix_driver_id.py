import psycopg2

def fix_driver_id():
    host = "db.nsrzxamkqeunugowbezz.supabase.co"
    port = 5432
    database = "postgres"
    user = "postgres"
    password = r"Aigitech@61"
    
    old_id = "5ee42a46-e91f-4b15-8ed8-8a122165e206"
    new_id = "f5ca8005-8254-44f8-a03e-26e4ae4d16ac"
    original_phone = "9840721715"
    temp_phone = "9840721715_temp"

    try:
        conn = psycopg2.connect(
            host=host,
            port=port,
            database=database,
            user=user,
            password=password
        )
        conn.autocommit = False # Transaction
        cursor = conn.cursor()
        
        # 1. Update old user's phone to temp
        print("Updating old user's phone to temporary value...")
        cursor.execute("UPDATE public.users SET phone = %s WHERE id = %s;", (temp_phone, old_id))
        
        # 2. Insert new user record with original phone and correct new ID
        print("Inserting synchronized user with new ID...")
        cursor.execute("""
            INSERT INTO public.users (id, name, phone, email, role, preferred_language, village)
            SELECT %s, name, %s, email, role, preferred_language, village
            FROM public.users WHERE id = %s;
        """, (new_id, original_phone, old_id))
        
        # 3. Update public.drivers referencing new ID
        print("Updating user_id in public.drivers...")
        cursor.execute(
            "UPDATE public.drivers SET user_id = %s WHERE user_id = %s;",
            (new_id, old_id)
        )
        
        # 4. Delete old user record
        print("Deleting old user record...")
        cursor.execute("DELETE FROM public.users WHERE id = %s;", (old_id,))
        
        conn.commit()
        print("Successfully synchronized driver account user IDs!")
        cursor.close()
        conn.close()
    except Exception as e:
        print("Error fixing driver ID:", e)

if __name__ == "__main__":
    fix_driver_id()
