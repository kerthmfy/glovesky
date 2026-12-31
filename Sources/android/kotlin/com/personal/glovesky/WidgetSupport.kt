package com.personal.glovesky

import android.content.Context
import org.json.JSONArray
import org.json.JSONObject
import java.io.File
import java.util.Calendar
import java.util.GregorianCalendar
import java.util.Locale
import java.util.TimeZone
import kotlin.math.abs

data class WidgetVehicle(
    val id: String,
    val name: String,
    val unit: String,
    val symbol: String,
    val odo: Double,
    val initialOdo: Double,
    val live: List<JSONObject>
)

data class WidgetReminder(
    val title: String,
    val detail: String,
    val overdue: Boolean,
    val soon: Boolean,
    val rank: Int,
    val sortDate: String,
    val sortOdo: Double
) {
    fun line(): String {
        val prefix = if (overdue) "Overdue · " else ""
        val suffix = if (detail.isNotEmpty()) " · $detail" else ""
        return prefix + title + suffix
    }
}

data class FuelSummary(
    val lastFill: JSONObject?,
    val lastAmount: Double,
    val lastDate: String,
    val lastVolume: Double,
    val lastPrice: Double,
    val latestKmPerL: Double?,
    val bestKmPerL: Double?,
    val avgKmPerL: Double?
)

data class MonthSummary(val spent: Double, val earned: Double, val balance: Double, val entries: Int)

// Shared read-only model for all Glovesky home-screen widgets. Every widget
// reads the same on-phone data.json; nothing here writes or syncs.
object WidgetSupport {
    private val CURRENCY_SYMBOLS = mapOf(
        "PHP" to "₱", "USD" to "$", "EUR" to "€", "GBP" to "£", "JPY" to "¥", "CNY" to "¥",
        "AUD" to "A$", "CAD" to "C$", "CHF" to "CHF", "HKD" to "HK$", "SGD" to "S$",
        "TWD" to "NT$", "INR" to "₹", "IDR" to "Rp", "MYR" to "RM", "THB" to "฿",
        "VND" to "₫", "KRW" to "₩", "AED" to "د.إ", "SAR" to "﷼", "PKR" to "₨",
        "BRL" to "R$", "MXN" to "MX$", "NGN" to "₦", "ZAR" to "R", "KES" to "KSh"
    )
    private val MONTHS = arrayOf(
        "Jan", "Feb", "Mar", "Apr", "May", "Jun",
        "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"
    )

    fun updateAll(ctx: Context) {
        GloveskyWidgetProvider().updateAll(ctx)
        GloveskyRemindersWidgetProvider().updateAll(ctx)
        GloveskyFuelWidgetProvider().updateAll(ctx)
        GloveskyCostsWidgetProvider().updateAll(ctx)
        GloveskyMiniWidgetProvider().updateAll(ctx)
    }

    fun num(obj: JSONObject?, key: String): Double {
        val v = obj?.opt(key) ?: return Double.NaN
        return when (v) {
            is Number -> v.toDouble()
            is String -> v.trim().toDoubleOrNull() ?: Double.NaN
            else -> Double.NaN
        }
    }

    fun text(obj: JSONObject?, key: String): String {
        val v = obj?.opt(key) ?: return ""
        if (v == JSONObject.NULL) return ""
        val s = v.toString()
        return if (s == "null") "" else s
    }

    fun currencySymbol(code: String?): String {
        val raw = (code ?: "").trim()
        if (raw.isEmpty()) return "₱"
        return CURRENCY_SYMBOLS[raw.uppercase(Locale.US)] ?: raw.take(4)
    }

    fun money(n: Double, symbol: String): String {
        val value = if (n.isFinite()) n else 0.0
        val body = "%,.2f".format(Locale.US, abs(value))
        return (if (value < 0) "-" else "") + symbol + body
    }

    fun number0(n: Double): String {
        val value = if (n.isFinite()) n else 0.0
        return "%,.0f".format(Locale.US, abs(value)).let { if (value < 0) "-$it" else it }
    }

    fun number1(n: Double): String = "%.1f".format(Locale.US, n)

    fun ymd(iso: String): Triple<Int, Int, Int>? {
        val m = Regex("^(\\d{4})-(\\d{2})-(\\d{2})").find(iso) ?: return null
        val y = m.groupValues[1].toIntOrNull() ?: return null
        val mo = m.groupValues[2].toIntOrNull() ?: return null
        val d = m.groupValues[3].toIntOrNull() ?: return null
        if (mo !in 1..12 || d !in 1..31) return null
        return Triple(y, mo, d)
    }

    fun shortDate(iso: String): String {
        val p = ymd(iso) ?: return iso
        val base = p.third.toString() + " " + MONTHS[p.second - 1]
        return if (p.first == Calendar.getInstance().get(Calendar.YEAR)) base else base + " " + p.first
    }

    fun dayNumber(y: Int, mo: Int, d: Int): Long {
        val cal = GregorianCalendar(TimeZone.getTimeZone("UTC"), Locale.US)
        cal.clear()
        cal.set(y, mo - 1, d)
        return cal.timeInMillis / 86400000L
    }

    fun todayNumber(): Long {
        val c = Calendar.getInstance()
        return dayNumber(c.get(Calendar.YEAR), c.get(Calendar.MONTH) + 1, c.get(Calendar.DAY_OF_MONTH))
    }

    fun load(ctx: Context): WidgetVehicle? {
        return try {
            val file = File(ctx.filesDir, "data.json")
            if (!file.exists() || file.length() == 0L) return null
            val doc = JSONObject(file.readText())
            val records = doc.optJSONArray("records") ?: JSONArray()
            val settings = doc.optJSONObject("settings") ?: JSONObject()
            val selected = text(settings, "selectedVehicleId")
            val live = ArrayList<JSONObject>()
            for (i in 0 until records.length()) {
                val r = records.optJSONObject(i) ?: continue
                if (!r.optBoolean("deleted", false)) live.add(r)
            }
            val vehicles = live.filter { text(it, "type") == "vehicle" }
            val vehicle = vehicles.firstOrNull { text(it, "id") == selected } ?: vehicles.firstOrNull() ?: return null
            val vid = text(vehicle, "id")
            val initial = num(vehicle, "initialOdometer").let { if (it.isNaN()) 0.0 else it }
            var maxOdo = initial
            for (r in live) {
                if (text(r, "vehicleId") != vid) continue
                val o = num(r, "odometer")
                if (!o.isNaN() && o > maxOdo) maxOdo = o
            }
            WidgetVehicle(
                id = vid,
                name = text(vehicle, "name").ifEmpty { "Your ride" },
                unit = text(vehicle, "distanceUnit").ifEmpty { "km" },
                symbol = currencySymbol(text(settings, "currency").ifEmpty { "PHP" }),
                odo = maxOdo,
                initialOdo = initial,
                live = live
            )
        } catch (_: Exception) {
            null
        }
    }

    private fun isFuel(r: JSONObject): Boolean {
        return text(r, "type") == "fuel" ||
            (text(r, "type") == "expense" && text(r, "category") == "Fuel")
    }

    private fun isFullFill(r: JSONObject): Boolean {
        val v = r.opt("fullTank")
        if (v == null || v == JSONObject.NULL) return true
        return when (v) {
            is Boolean -> v
            is Number -> v.toInt() != 0
            else -> {
                val s = v.toString().trim().lowercase(Locale.US)
                s != "false" && s != "0"
            }
        }
    }

    private fun entryAmount(r: JSONObject): Double {
        val amount = num(r, "amount")
        if (!amount.isNaN()) return amount
        val volume = num(r, "volume")
        val price = num(r, "pricePerUnit")
        return if (!volume.isNaN() && !price.isNaN()) volume * price else 0.0
    }

    private fun serviceTotal(r: JSONObject): Double {
        val items = r.optJSONArray("items")
        var sum = 0.0
        if (items != null && items.length() > 0) {
            for (i in 0 until items.length()) {
                val c = num(items.optJSONObject(i), "cost")
                if (!c.isNaN()) sum += c
            }
        } else {
            val c = num(r, "cost")
            if (!c.isNaN()) sum = c
        }
        val discount = num(r, "discount").let { if (it.isNaN()) 0.0 else it }
        return maxOf(0.0, sum - discount)
    }

    fun reminders(v: WidgetVehicle): List<WidgetReminder> {
        val out = ArrayList<WidgetReminder>()
        val today = todayNumber()
        val soonLimit = if (v.unit == "mi") 300.0 else 500.0
        for (r in v.live) {
            if (text(r, "vehicleId") != v.id) continue
            if (text(r, "type") != "reminder" || !r.optBoolean("active", true)) continue
            val date = text(r, "dueDate")
            val dueOdo = num(r, "dueOdometer").let { if (it.isNaN()) 0.0 else it }
            if (date.isEmpty() && dueOdo <= 0.0) continue
            var overdue = false
            var soon = false
            if (date.isNotEmpty()) {
                val p = ymd(date)
                if (p != null) {
                    val days = dayNumber(p.first, p.second, p.third) - today
                    if (days < 0) overdue = true else if (days <= 30) soon = true
                }
            }
            if (dueOdo > 0.0) {
                val left = dueOdo - v.odo
                if (left < 0) overdue = true else if (left <= soonLimit) soon = true
            }
            val title = text(r, "title").ifEmpty { text(r, "kind").ifEmpty { "Reminder" } }
            val detail = when {
                date.isNotEmpty() -> shortDate(date)
                dueOdo > 0.0 -> "at " + number0(dueOdo) + " " + v.unit
                else -> ""
            }
            out.add(
                WidgetReminder(
                    title = title,
                    detail = detail,
                    overdue = overdue,
                    soon = soon,
                    rank = if (overdue) 0 else if (soon) 1 else 2,
                    sortDate = if (date.isNotEmpty()) date else "9999-12-31",
                    sortOdo = if (dueOdo > 0.0) dueOdo else Double.MAX_VALUE
                )
            )
        }
        out.sortWith(compareBy<WidgetReminder> { it.rank }
            .thenBy { it.sortDate }
            .thenBy { it.sortOdo })
        return out
    }

    fun fuelSummary(v: WidgetVehicle): FuelSummary {
        val fuels = v.live.filter {
            text(it, "vehicleId") == v.id && isFuel(it)
        }
        val lastFill = fuels.maxByOrNull { text(it, "date") }
        val lastAmount = if (lastFill != null) entryAmount(lastFill) else 0.0
        val lastVolume = num(lastFill, "volume").let { if (it.isNaN()) 0.0 else it }
        var lastPrice = num(lastFill, "pricePerUnit").let { if (it.isNaN()) 0.0 else it }
        if (lastPrice <= 0.0 && lastVolume > 0.0 && lastAmount > 0.0) lastPrice = lastAmount / lastVolume

        val fills = fuels.filter { r ->
            num(r, "volume") > 0.0 && num(r, "odometer") > 0.0
        }.sortedWith(compareBy<JSONObject> { num(it, "odometer") }
            .thenBy { text(it, "date") }
            .thenBy { num(it, "updatedAt").let { t -> if (t.isNaN()) 0.0 else t } })

        var lastFullOdo: Double? = null
        var pendingVol = 0.0
        var pendingCost = 0.0
        var latest: Double? = null
        var best: Double? = null
        var sumDist = 0.0
        var sumVol = 0.0
        for (r in fills) {
            val full = isFullFill(r)
            val odo = num(r, "odometer")
            val vol = num(r, "volume").let { if (it.isNaN()) 0.0 else it }
            val cost = entryAmount(r)
            if (lastFullOdo == null) {
                if (full) lastFullOdo = odo
                continue
            }
            if (odo <= lastFullOdo) {
                if (full) {
                    lastFullOdo = odo
                    pendingVol = 0.0
                    pendingCost = 0.0
                }
                continue
            }
            pendingVol += vol
            pendingCost += cost
            if (!full) continue
            val dist = odo - lastFullOdo
            if (dist > 0.0 && pendingVol > 0.0) {
                val kmPerL = dist / pendingVol
                latest = kmPerL
                if (best == null || kmPerL > best) best = kmPerL
                sumDist += dist
                sumVol += pendingVol
            }
            lastFullOdo = odo
            pendingVol = 0.0
            pendingCost = 0.0
        }
        return FuelSummary(
            lastFill = lastFill,
            lastAmount = lastAmount,
            lastDate = if (lastFill != null) text(lastFill, "date") else "",
            lastVolume = lastVolume,
            lastPrice = lastPrice,
            latestKmPerL = latest,
            bestKmPerL = best,
            avgKmPerL = if (sumVol > 0.0) sumDist / sumVol else null
        )
    }

    fun monthSummary(v: WidgetVehicle): MonthSummary {
        val now = Calendar.getInstance()
        val monthPrefix = String.format(Locale.US, "%04d-%02d", now.get(Calendar.YEAR), now.get(Calendar.MONTH) + 1)
        var spent = 0.0
        var earned = 0.0
        var entries = 0
        for (r in v.live) {
            if (text(r, "vehicleId") != v.id) continue
            if (!text(r, "date").startsWith(monthPrefix)) continue
            when (text(r, "type")) {
                "service" -> {
                    spent += serviceTotal(r)
                    entries++
                }
                "expense" -> {
                    spent += entryAmount(r)
                    entries++
                }
                "income" -> {
                    earned += entryAmount(r)
                    entries++
                }
            }
        }
        return MonthSummary(spent, earned, earned - spent, entries)
    }
}
