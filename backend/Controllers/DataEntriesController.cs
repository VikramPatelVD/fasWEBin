using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using backend.Data;
using backend.Models;
using Npgsql;
using NpgsqlTypes;
using System.Data;

namespace backend.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    public class DataEntriesController : ControllerBase
    {
        private readonly AppDbContext _context;

        public DataEntriesController(AppDbContext context)
        {
            _context = context;
        }

        // [HttpGet]
        // public async Task<ActionResult<IEnumerable<DataEntry>>> GetDataEntries()
        // {
        //     return await _context.DataEntries.OrderByDescending(d => d.EntryDate).ToListAsync();
        // }

        // [HttpGet]

        // public async Task<IActionResult> GetAwbsViaSp(int? id = null)
        // {
        //     try
        //     {
        //         // If id is null, it passes NULL to the SQL function. 
        //         id = 22;
        //         var awbs = await _context.DataEntries
        //             .FromSqlInterpolated($"SELECT * FROM sp_get_dataentries({id})")
        //             .ToListAsync();

        //         return Ok(awbs);
        //     }
        //     catch (Exception ex)
        //     {
        //         Console.WriteLine($"Error fetching AWBs via SP: {ex.Message}");
        //         return StatusCode(500, "An error occurred while retrieving records.");
        //     }
        // }


        [HttpGet]
        public async Task<IActionResult> GetAwbsViaSp([FromQuery] int clientId)
        {
            try
            {
                // Pass the clientId received from the React frontend to your stored procedure
                var awbs = await _context.DataEntries
                    .FromSqlInterpolated($"SELECT * FROM sp_get_dataentries({clientId})")
                    .ToListAsync();

                return Ok(awbs);
            }
            catch (Exception ex)
            {
                Console.WriteLine($"Error fetching AWBs via SP: {ex.Message}");
                return StatusCode(500, "An error occurred while retrieving records.");
            }
        }

            
        // [HttpPost]
        // public async Task<ActionResult<DataEntry>> PostDataEntry(DataEntry dataEntry)
        // {
        //     _context.DataEntries.Add(dataEntry);
        //     await _context.SaveChangesAsync();
        //     return CreatedAtAction(nameof(GetAwbsViaSp), new { id = dataEntry.Id }, dataEntry);
        // }


        // POST api/awbsp -> inserts a record via the sp_insert_awb(...) stored procedure
        [HttpPost]
        public async Task<IActionResult> CreateAwbViaSp([FromBody] DataEntry awb)
        {
            if (!ModelState.IsValid)
                return BadRequest(ModelState);

            try
            {
                // The stored procedure column is "timestamp without time zone",
                // so we keep the UTC value but strip the Kind tag Npgsql objects to.
                var awbDtUtc = DateTime.SpecifyKind(awb.EntryDate.ToUniversalTime(), DateTimeKind.Unspecified);

                var connection = (NpgsqlConnection)_context.Database.GetDbConnection();
                if (connection.State != ConnectionState.Open)
                    await connection.OpenAsync();

                await using var cmd = connection.CreateCommand();
                cmd.CommandText =
                    "CALL sp_insert_dataentries(@p_client_id, @p_client_name, " +
                    "@p_entry_date, @p_quantity, @p_rate, @p_amount, @p_remarks, NULL)";

                cmd.Parameters.Add(new NpgsqlParameter("p_client_id", awb.ClientId));
                cmd.Parameters.Add(new NpgsqlParameter("p_client_name", awb.ClientName));
                cmd.Parameters.Add(new NpgsqlParameter("p_entry_date", NpgsqlDbType.Timestamp) { Value = awbDtUtc });
                cmd.Parameters.Add(new NpgsqlParameter("p_quantity", awb.Quantity));
                cmd.Parameters.Add(new NpgsqlParameter("p_rate", (object?)awb.Rate ?? DBNull.Value));
                cmd.Parameters.Add(new NpgsqlParameter("p_amount", (object?)awb.Amount ?? DBNull.Value));
                cmd.Parameters.Add(new NpgsqlParameter("p_remarks", (object?)awb.Remarks ?? DBNull.Value));

                int newId;
                await using (var reader = await cmd.ExecuteReaderAsync())
                {
                    await reader.ReadAsync();
                    newId = reader.GetInt32(reader.GetOrdinal("p_new_id"));
                }

                return Ok(new { id = newId, message = "AWB created via stored procedure." });
            }
            catch (Exception ex)
            {
                Console.WriteLine($"Error inserting AWB via SP: {ex.Message}");
                return StatusCode(500, "An error occurred while saving the record via stored procedure.");
            }
        }



        [HttpPut("{id}")]
        public async Task<IActionResult> PutDataEntry(int id, DataEntry dataEntry)
        {
            if (id != dataEntry.Id) return BadRequest();

            _context.Entry(dataEntry).State = EntityState.Modified;
            await _context.SaveChangesAsync();
            return NoContent();
        }

        [HttpDelete("{id}")]
        public async Task<IActionResult> DeleteDataEntry(int id)
        {
            var dataEntry = await _context.DataEntries.FindAsync(id);
            if (dataEntry == null) return NotFound();

            _context.DataEntries.Remove(dataEntry);
            await _context.SaveChangesAsync();
            return NoContent();
        }
    }
}